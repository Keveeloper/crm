import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { Brackets, EntityManager, Not, Repository } from 'typeorm';
import { ActivitiesService } from '../activities/activities.service.js';
import type { Paginated } from '../common/dto/pagination.dto.js';
import {
  isUniqueViolation,
  withAuditUsers,
} from '../common/database/query.helpers.js';
import { assertRelatedExists } from '../common/database/related-record.js';
import { HistoryService } from '../history/history.service.js';
import { Contact } from './contact.entity.js';
import {
  CreateContactDto,
  ListContactsQueryDto,
  UpdateContactDto,
} from './dto/contact.dto.js';

const ENTITY = 'contacts';

@Injectable()
export class ContactsService {
  constructor(
    @InjectRepository(Contact) private readonly repo: Repository<Contact>,
    private readonly auth: AuthenticationContext,
    private readonly history: HistoryService,
    private readonly activities: ActivitiesService,
  ) {}

  async findAll({
    page,
    limit,
    search,
    accountId,
  }: ListContactsQueryDto): Promise<Paginated<Contact>> {
    const qb = this.baseQuery().where('contact.organizationId = :org', {
      org: this.auth.requireUser().organizationId,
    });
    if (accountId) qb.andWhere('contact.accountId = :accountId', { accountId });
    if (search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('contact.name ILIKE :s')
            .orWhere('contact.email ILIKE :s')
            .orWhere('account.name ILIKE :s'),
        ),
        { s: `%${search}%` },
      );
    }
    const [data, total] = await qb
      .orderBy('contact.isPrimary', 'DESC')
      .addOrderBy('contact.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Contact> {
    const contact = await withAuditUsers(this.baseQuery(), 'contact')
      .where('contact.id = :id AND contact.organizationId = :org', {
        id,
        org: this.auth.requireUser().organizationId,
      })
      .getOne();
    if (!contact) throw new NotFoundException('Contacto no encontrado');
    return contact;
  }

  async create(dto: CreateContactDto) {
    const me = this.auth.requireUser();
    await assertRelatedExists(
      this.repo.manager,
      'accounts',
      dto.accountId,
      me.organizationId,
    );
    const contact = await this.repo.manager.transaction((manager) =>
      this.insert(manager, dto),
    );
    return this.findOne(contact.id);
  }

  async update(id: string, dto: UpdateContactDto) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    if (dto.accountId) {
      await assertRelatedExists(
        this.repo.manager,
        'accounts',
        dto.accountId,
        me.organizationId,
      );
    }
    try {
      await this.repo.manager.transaction(async (manager) => {
        await manager.update(
          Contact,
          { id, organizationId: me.organizationId },
          { ...dto, updatedById: me.id },
        );
        if (dto.isPrimary) {
          await this.unsetOtherPrimaries(
            manager,
            dto.accountId ?? before.accountId,
            id,
          );
        }
        await this.history.recordChanges(ENTITY, before, dto, manager);
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Ya existe un contacto con ese externalId');
      throw error;
    }
    return this.findOne(id);
  }

  async remove(id: string) {
    const me = this.auth.requireUser();
    await this.findOne(id);
    await this.repo.manager.transaction(async (manager) => {
      await this.activities.removeFor(manager, ENTITY, id);
      await manager.delete(Contact, { id, organizationId: me.organizationId });
    });
  }

  // ---------- Usados por otros módulos ----------

  /** Inserta un contacto (en la transacción que se pase) y registra su creación. */
  async insert(
    manager: EntityManager,
    data: Partial<Contact>,
  ): Promise<Contact> {
    const me = this.auth.requireUser();
    try {
      const contact = await manager.save(
        manager.create(Contact, {
          ...data,
          organizationId: me.organizationId,
          createdById: me.id,
          updatedById: me.id,
        }),
      );
      if (contact.isPrimary)
        await this.unsetOtherPrimaries(manager, contact.accountId, contact.id);
      await this.history.recordCreated(ENTITY, contact, manager);
      return contact;
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Ya existe un contacto con ese externalId');
      throw error;
    }
  }

  private unsetOtherPrimaries(
    manager: EntityManager,
    accountId: string,
    keepId: string,
  ) {
    return manager.update(
      Contact,
      { accountId, isPrimary: true, id: Not(keepId) },
      { isPrimary: false },
    );
  }

  private baseQuery() {
    return this.repo
      .createQueryBuilder('contact')
      .leftJoin('contact.account', 'account')
      .addSelect(['account.id', 'account.name']);
  }
}
