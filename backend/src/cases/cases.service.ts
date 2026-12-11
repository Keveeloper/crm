import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { Repository } from 'typeorm';
import { ActivitiesService } from '../activities/activities.service.js';
import type { Paginated } from '../common/dto/pagination.dto.js';
import {
  isUniqueViolation,
  withAuditUsers,
  withOwner,
} from '../common/database/query.helpers.js';
import {
  assertActiveUser,
  assertContactOfAccount,
  assertRelatedExists,
} from '../common/database/related-record.js';
import { HistoryService } from '../history/history.service.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { CASE_PRIORITIES, SupportCase } from './case.entity.js';
import {
  CreateCaseDto,
  ListCasesQueryDto,
  UpdateCaseDto,
} from './dto/case.dto.js';

const ENTITY = 'cases';

@Injectable()
export class CasesService {
  constructor(
    @InjectRepository(SupportCase)
    private readonly repo: Repository<SupportCase>,
    private readonly auth: AuthenticationContext,
    private readonly history: HistoryService,
    private readonly activities: ActivitiesService,
    private readonly organizations: OrganizationsService,
  ) {}

  /** Primero los abiertos, del más urgente y antiguo al menos; luego los cerrados, por fecha de cierre. */
  async findAll(query: ListCasesQueryDto): Promise<Paginated<SupportCase>> {
    const { page, limit, search, status, openOnly, priority } = query;
    const { accountId, contactId, ownerId } = query;
    const qb = this.baseQuery();
    if (status) qb.andWhere('sc.status = :status', { status });
    if (openOnly) qb.andWhere(`sc.status <> 'closed'`);
    if (priority) qb.andWhere('sc.priority = :priority', { priority });
    if (accountId) qb.andWhere('sc.accountId = :accountId', { accountId });
    if (contactId) qb.andWhere('sc.contactId = :contactId', { contactId });
    if (ownerId === 'none') qb.andWhere('sc.ownerId IS NULL');
    else if (ownerId)
      qb.andWhere('sc.ownerId = :ownerId', {
        ownerId: ownerId === 'me' ? this.auth.requireUser().id : ownerId,
      });
    if (search)
      qb.andWhere(
        '(sc.number ILIKE :s OR sc.subject ILIKE :s OR account.name ILIKE :s)',
        { s: `%${search}%` },
      );
    const [data, total] = await qb
      .orderBy('sc.closedAt', 'DESC', 'NULLS FIRST')
      .addOrderBy(
        `array_position(ARRAY['${CASE_PRIORITIES.join("','")}'], sc.priority::text)`,
        'DESC',
      )
      .addOrderBy('sc.createdAt', 'ASC')
      // offset/limit: skip/take no admite ordenar por una expresión.
      .offset((page - 1) * limit)
      .limit(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }

  /** Indicadores del inicio. */
  stats() {
    const count = (where: string) =>
      `COUNT(*) FILTER (WHERE sc.status <> 'closed'${where})::int`;
    return this.repo
      .createQueryBuilder('sc')
      .select(count(''), 'open')
      .addSelect(count(` AND sc.priority = 'urgent'`), 'urgent')
      .addSelect(count(' AND sc.ownerId IS NULL'), 'unassigned')
      .where('sc.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      })
      .getRawOne<Record<'open' | 'urgent' | 'unassigned', number>>();
  }

  async findOne(id: string): Promise<SupportCase> {
    const found = await withAuditUsers(this.baseQuery(), 'sc')
      .andWhere('sc.id = :id', { id })
      .getOne();
    if (!found) throw new NotFoundException('Caso no encontrado');
    return found;
  }

  async create(dto: CreateCaseDto) {
    const me = this.auth.requireUser();
    await this.assertReferences(dto, dto.accountId);
    const id = await this.handleDuplicates(() =>
      this.repo.manager.transaction(async (manager) => {
        const created = await manager.save(
          manager.create(SupportCase, {
            ...dto,
            number: await this.organizations.nextNumber(manager, 'case'),
            ownerId:
              dto.ownerId !== undefined
                ? dto.ownerId
                : me.type === 'standard'
                  ? me.id
                  : null,
            closedAt: dto.status === 'closed' ? new Date() : null,
            organizationId: me.organizationId,
            createdById: me.id,
            updatedById: me.id,
          }),
        );
        await this.history.recordCreated(ENTITY, created, manager);
        return created.id;
      }),
    );
    return this.findOne(id);
  }

  async update(id: string, dto: UpdateCaseDto) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    const changes: Partial<SupportCase> = { ...dto };
    const accountId =
      dto.accountId !== undefined ? dto.accountId : before.accountId;
    // Si cambia la cuenta, el contacto anterior ya no corresponde.
    if (accountId !== before.accountId && dto.contactId === undefined)
      changes.contactId = null;
    await this.assertReferences(dto, accountId);
    if (dto.status && dto.status !== before.status) {
      if (dto.status === 'closed') changes.closedAt = new Date();
      else if (before.status === 'closed') changes.closedAt = null;
    }
    await this.handleDuplicates(() =>
      this.repo.update(
        { id, organizationId: me.organizationId },
        { ...changes, updatedById: me.id },
      ),
    );
    await this.history.recordChanges(ENTITY, before, changes);
    return this.findOne(id);
  }

  async remove(id: string) {
    const { organizationId } = await this.findOne(id);
    await this.repo.manager.transaction(async (manager) => {
      await this.activities.removeFor(manager, ENTITY, id);
      await manager.delete(SupportCase, { id, organizationId });
    });
  }

  // ---------- Internos ----------

  private async assertReferences(
    dto: UpdateCaseDto,
    accountId: string | null | undefined,
  ) {
    const { organizationId: org } = this.auth.requireUser();
    const { manager } = this.repo;
    if (dto.accountId)
      await assertRelatedExists(manager, 'accounts', dto.accountId, org);
    await assertContactOfAccount(manager, dto.contactId, accountId, org);
    await assertActiveUser(manager, dto.ownerId, org);
  }

  private async handleDuplicates<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Ya existe un caso con ese externalId');
      throw error;
    }
  }

  private baseQuery() {
    return withOwner(this.repo.createQueryBuilder('sc'), 'sc')
      .leftJoin('sc.account', 'account')
      .addSelect(['account.id', 'account.name'])
      .leftJoin('sc.contact', 'contact')
      .addSelect(['contact.id', 'contact.name'])
      .where('sc.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      });
  }
}
