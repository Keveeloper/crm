import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { Brackets, EntityManager, Repository } from 'typeorm';
import { Account } from '../accounts/account.entity.js';
import { AccountsService } from '../accounts/accounts.service.js';
import { ActivitiesService } from '../activities/activities.service.js';
import type { Paginated } from '../common/dto/pagination.dto.js';
import {
  isUniqueViolation,
  withAuditUsers,
  withOwner,
} from '../common/database/query.helpers.js';
import {
  assertActiveUser,
  assertRelatedExists,
} from '../common/database/related-record.js';
import { assertPermission } from '../common/permissions/assert-permission.js';
import { ContactsService } from '../contacts/contacts.service.js';
import { DocumentsService } from '../documents/documents.service.js';
import { HistoryService } from '../history/history.service.js';
import { OpportunitiesService } from '../opportunities/opportunities.service.js';
import { ConvertLeadDto } from './dto/convert-lead.dto.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import { ListLeadsQueryDto } from './dto/list-leads-query.dto.js';
import { UpdateLeadDto, UpsertLeadDto } from './dto/update-lead.dto.js';
import { Lead } from './lead.entity.js';

const ENTITY = 'leads';

@Injectable()
export class LeadsService {
  constructor(
    @InjectRepository(Lead) private readonly repo: Repository<Lead>,
    private readonly auth: AuthenticationContext,
    private readonly history: HistoryService,
    private readonly accounts: AccountsService,
    private readonly contacts: ContactsService,
    private readonly activities: ActivitiesService,
    private readonly documents: DocumentsService,
    private readonly opportunities: OpportunitiesService,
  ) {}

  // ---------- Consultas ----------

  async findAll(query: ListLeadsQueryDto): Promise<Paginated<Lead>> {
    const { page, limit, search, status, source, ownerId, includeConverted } =
      query;
    const me = this.auth.requireUser();
    const qb = withOwner(this.repo.createQueryBuilder('lead'), 'lead').where(
      'lead.organizationId = :org',
      {
        org: me.organizationId,
      },
    );
    if (status) qb.andWhere('lead.status = :status', { status });
    else if (!includeConverted) qb.andWhere("lead.status <> 'converted'");
    if (source) qb.andWhere('lead.source = :source', { source });
    if (ownerId === 'none') qb.andWhere('lead.ownerId IS NULL');
    else if (ownerId)
      qb.andWhere('lead.ownerId = :ownerId', {
        ownerId: ownerId === 'me' ? me.id : ownerId,
      });
    if (search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('lead.name ILIKE :s')
            .orWhere('lead.company ILIKE :s')
            .orWhere('lead.email ILIKE :s')
            .orWhere('lead.taxId ILIKE :s'),
        ),
        { s: `%${search}%` },
      );
    }
    const [data, total] = await qb
      .orderBy('lead.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }

  /** Conteo por estado (para el inicio). */
  async countByStatus() {
    const rows = await this.repo
      .createQueryBuilder('lead')
      .select('lead.status', 'status')
      .addSelect('COUNT(*)::int', 'count')
      .where('lead.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      })
      .groupBy('lead.status')
      .getRawMany<{ status: string; count: number }>();
    return Object.fromEntries(rows.map((r) => [r.status, r.count]));
  }

  async findOne(id: string): Promise<Lead> {
    const lead = await withAuditUsers(
      withOwner(this.repo.createQueryBuilder('lead'), 'lead'),
      'lead',
    )
      .leftJoin('lead.convertedAccount', 'convertedAccount')
      .addSelect(['convertedAccount.id', 'convertedAccount.name'])
      .leftJoin('lead.convertedContact', 'convertedContact')
      .addSelect(['convertedContact.id', 'convertedContact.name'])
      .where('lead.id = :id AND lead.organizationId = :org', {
        id,
        org: this.auth.requireUser().organizationId,
      })
      .getOne();
    if (!lead) throw new NotFoundException('Candidato no encontrado');
    return lead;
  }

  // ---------- Escritura ----------

  /** Crea un candidato. 409 con los posibles duplicados (mismo NIT o correo) salvo allowDuplicates. */
  async create(dto: CreateLeadDto, allowDuplicates = false) {
    const me = this.auth.requireUser();
    if (!allowDuplicates) {
      const duplicates = await this.findDuplicates(dto);
      if (duplicates.leads.length || duplicates.accounts.length) {
        throw new ConflictException({
          message:
            'Ya existe un candidato o una cuenta con el mismo NIT o correo',
          duplicates,
        });
      }
    }
    await assertActiveUser(this.repo.manager, dto.ownerId, me.organizationId);
    const lead = await this.insert({
      ...dto,
      ownerId:
        dto.ownerId !== undefined
          ? dto.ownerId
          : me.type === 'standard'
            ? me.id
            : null,
    });
    return this.findOne(lead.id);
  }

  async update(id: string, dto: UpdateLeadDto) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    if (before.status === 'converted') {
      throw new BadRequestException(
        'Un candidato convertido no se puede modificar',
      );
    }
    await assertActiveUser(this.repo.manager, dto.ownerId, me.organizationId);
    try {
      await this.repo.update(
        { id, organizationId: me.organizationId },
        { ...dto, updatedById: me.id },
      );
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException(
          'Ya existe un candidato con ese externalId',
        );
      throw error;
    }
    await this.history.recordChanges(ENTITY, before, dto);
    return this.findOne(id);
  }

  async remove(id: string) {
    const me = this.auth.requireUser();
    await this.findOne(id);
    await this.repo.manager.transaction(async (manager) => {
      await this.activities.removeFor(manager, ENTITY, id);
      await this.documents.removeFor(manager, ENTITY, id);
      await manager.delete(Lead, { id, organizationId: me.organizationId });
    });
  }

  /**
   * Para integraciones (SaaS logístico): crea o actualiza el candidato con ese externalId.
   * - Si ya existe con ese externalId → se actualiza (si ya se convirtió, se devuelve sin cambios).
   * - Si existe un candidato abierto con el mismo NIT o correo → se le asigna el externalId.
   * - Si el NIT ya es de una cuenta → 409 (ya es cliente).
   * - Si no → se crea con origen "saas".
   */
  async upsertByExternalId(externalId: string, dto: UpsertLeadDto) {
    const me = this.auth.requireUser();
    const org = me.organizationId;

    const existing = await this.repo.findOneBy({
      organizationId: org,
      externalId,
    });
    if (existing) {
      if (existing.status === 'converted')
        return { created: false, lead: await this.findOne(existing.id) };
      return { created: false, lead: await this.update(existing.id, dto) };
    }

    const duplicates = await this.findDuplicates(dto);
    const match = duplicates.leads.find((l) => !l.externalId);
    if (match) {
      return {
        created: false,
        lead: await this.update(match.id, { ...dto, externalId }),
      };
    }
    if (duplicates.accounts.length) {
      throw new ConflictException({
        message: 'Esta empresa ya es una cuenta en el CRM',
        duplicates,
      });
    }

    await assertActiveUser(this.repo.manager, dto.ownerId, org);
    const lead = await this.insert({
      ...dto,
      source: dto.source ?? 'saas',
      externalId,
      ownerId: dto.ownerId ?? null,
    });
    return { created: true, lead: await this.findOne(lead.id) };
  }

  /**
   * Convierte el candidato en cuenta + contacto (como en Salesforce).
   * Exige los documentos obligatorios aprobados (un admin puede saltarse la revisión).
   * Los documentos y actividades del candidato pasan a la cuenta.
   */
  async convert(id: string, dto: ConvertLeadDto) {
    const me = this.auth.requireUser();
    assertPermission(me, 'accounts', 'edit');
    assertPermission(me, 'contacts', 'edit');
    if (dto.opportunityName) assertPermission(me, 'opportunities', 'edit');
    const lead = await this.findOne(id);
    if (lead.status === 'converted')
      throw new BadRequestException('El candidato ya fue convertido');

    const missing = await this.documents.missingRequired(
      this.repo.manager,
      'leads',
      id,
    );
    const canSkip = dto.skipDocumentCheck === true && me.role === 'admin';
    if (missing.length && !canSkip) {
      throw new BadRequestException({
        message: 'Faltan documentos obligatorios aprobados',
        missingDocuments: missing,
      });
    }

    const result = await this.repo.manager.transaction(async (manager) => {
      const account = await this.resolveAccount(manager, lead, dto);
      const contact = await this.contacts.insert(manager, {
        accountId: account.id,
        name: lead.name,
        title: lead.title,
        email: lead.email,
        phone: lead.phone,
        isPrimary: !dto.existingAccountId,
      });
      await this.documents.moveAll(manager, lead.id, account.id);
      await this.activities.moveAll(
        manager,
        { type: 'leads', id: lead.id },
        { type: 'accounts', id: account.id },
      );

      const changes = {
        status: 'converted' as const,
        convertedAt: new Date(),
        convertedAccountId: account.id,
        convertedContactId: contact.id,
      };
      await manager.update(Lead, { id }, { ...changes, updatedById: me.id });
      await this.history.recordChanges(
        ENTITY,
        lead,
        { status: changes.status },
        manager,
      );
      const opportunity = dto.opportunityName
        ? await this.opportunities.insert(manager, {
            name: dto.opportunityName,
            accountId: account.id,
            contactId: contact.id,
            ownerId: lead.ownerId,
          })
        : null;
      return {
        accountId: account.id,
        contactId: contact.id,
        opportunityId: opportunity?.id ?? null,
      };
    });

    return { ...result, lead: await this.findOne(id) };
  }

  // ---------- Internos ----------

  private async resolveAccount(
    manager: EntityManager,
    lead: Lead,
    dto: ConvertLeadDto,
  ): Promise<Account> {
    const me = this.auth.requireUser();
    if (dto.existingAccountId) {
      await assertRelatedExists(
        manager,
        'accounts',
        dto.existingAccountId,
        me.organizationId,
      );
      return manager.findOneByOrFail(Account, { id: dto.existingAccountId });
    }
    const name = lead.company ?? lead.name;
    const duplicates = await this.accounts.findDuplicates(
      manager,
      me.organizationId,
      {
        name,
        taxId: lead.taxId,
      },
    );
    if (duplicates.length) {
      throw new ConflictException({
        message:
          'Ya existe una cuenta con el mismo NIT o nombre: elige la cuenta existente',
        duplicates,
      });
    }
    return this.accounts.insert(manager, {
      name,
      type: dto.accountType ?? 'customer',
      taxId: lead.taxId,
      website: lead.website,
      phone: lead.phone,
      email: lead.email,
      city: lead.city,
      description: lead.description,
      driveFolderUrl: lead.driveFolderUrl,
      ownerId: lead.ownerId,
    });
  }

  private async insert(data: Partial<Lead>) {
    const me = this.auth.requireUser();
    try {
      const lead = await this.repo.save(
        this.repo.create({
          ...data,
          organizationId: me.organizationId,
          createdById: me.id,
          updatedById: me.id,
        }),
      );
      await this.history.recordCreated(ENTITY, lead);
      return lead;
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException(
          'Ya existe un candidato con ese externalId',
        );
      throw error;
    }
  }

  /** Candidatos abiertos y cuentas con el mismo NIT o correo. */
  private async findDuplicates({
    email,
    taxId,
  }: {
    email?: string | null;
    taxId?: string | null;
  }) {
    const org = this.auth.requireUser().organizationId;
    if (!email && !taxId) return { leads: [], accounts: [] };

    const leads = await this.repo
      .createQueryBuilder('lead')
      .select([
        'lead.id',
        'lead.name',
        'lead.company',
        'lead.email',
        'lead.taxId',
        'lead.externalId',
      ])
      .where("lead.organizationId = :org AND lead.status <> 'converted'", {
        org,
      })
      .andWhere(
        new Brackets((w) => {
          if (taxId) w.orWhere('lead.taxId = :taxId', { taxId });
          if (email) w.orWhere('LOWER(lead.email) = LOWER(:email)', { email });
        }),
      )
      .take(5)
      .getMany();

    const accounts = taxId
      ? await this.repo.manager.find(Account, {
          select: { id: true, name: true, taxId: true },
          where: { organizationId: org, taxId },
          take: 5,
        })
      : [];
    return { leads, accounts };
  }
}
