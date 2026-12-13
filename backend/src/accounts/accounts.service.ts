import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { Brackets, EntityManager, Repository } from 'typeorm';
import { ActivitiesService } from '../activities/activities.service.js';
import type { Paginated } from '../common/dto/pagination.dto.js';
import {
  isForeignKeyViolation,
  isUniqueViolation,
  withAuditUsers,
  withOwner,
} from '../common/database/query.helpers.js';
import { assertActiveUser } from '../common/database/related-record.js';
import { DocumentsService } from '../documents/documents.service.js';
import { HistoryService } from '../history/history.service.js';
import { PriceBooksService } from '../pricebooks/price-books.service.js';
import { Account } from './account.entity.js';
import {
  CreateAccountDto,
  ListAccountsQueryDto,
  UpdateAccountDto,
} from './dto/account.dto.js';

const ENTITY = 'accounts';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account) private readonly repo: Repository<Account>,
    private readonly auth: AuthenticationContext,
    private readonly history: HistoryService,
    private readonly activities: ActivitiesService,
    private readonly documents: DocumentsService,
    private readonly priceBooks: PriceBooksService,
  ) {}

  async findAll({
    page,
    limit,
    search,
    type,
    ownerId,
  }: ListAccountsQueryDto): Promise<Paginated<Account>> {
    const me = this.auth.requireUser();
    const qb = withOwner(
      this.repo.createQueryBuilder('account'),
      'account',
    ).where('account.organizationId = :org', { org: me.organizationId });
    if (type) qb.andWhere('account.type = :type', { type });
    if (ownerId)
      qb.andWhere('account.ownerId = :ownerId', {
        ownerId: ownerId === 'me' ? me.id : ownerId,
      });
    if (search) {
      qb.andWhere(
        new Brackets((w) =>
          w
            .where('account.name ILIKE :s')
            .orWhere('account.taxId ILIKE :s')
            .orWhere('account.city ILIKE :s'),
        ),
        { s: `%${search}%` },
      );
    }
    const [data, total] = await qb
      .orderBy('account.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }

  /** Búsqueda liviana para selectores (id y nombre). */
  lookup(search?: string) {
    const qb = this.repo
      .createQueryBuilder('account')
      .select([
        'account.id',
        'account.name',
        'account.taxIdType',
        'account.taxId',
      ])
      .where('account.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      });
    if (search)
      qb.andWhere('(account.name ILIKE :s OR account.taxId ILIKE :s)', {
        s: `%${search}%`,
      });
    return qb.orderBy('account.name', 'ASC').take(20).getMany();
  }

  async findOne(id: string): Promise<Account> {
    const account = await withAuditUsers(
      withOwner(this.repo.createQueryBuilder('account'), 'account'),
      'account',
    )
      .leftJoin('account.priceBook', 'priceBook')
      .addSelect(['priceBook.id', 'priceBook.name'])
      .where('account.id = :id AND account.organizationId = :org', {
        id,
        org: this.auth.requireUser().organizationId,
      })
      .getOne();
    if (!account) throw new NotFoundException('Cuenta no encontrada');
    return account;
  }

  async create(dto: CreateAccountDto, allowDuplicates = false) {
    const me = this.auth.requireUser();
    if (!allowDuplicates) {
      const duplicates = await this.findDuplicates(
        this.repo.manager,
        me.organizationId,
        dto,
      );
      if (duplicates.length) {
        throw new ConflictException({
          message: 'Ya existe una cuenta con el mismo NIT o nombre',
          duplicates,
        });
      }
    }
    await assertActiveUser(this.repo.manager, dto.ownerId, me.organizationId);
    await this.priceBooks.findActive(dto.priceBookId);
    const account = await this.insert(this.repo.manager, {
      ...dto,
      ownerId:
        dto.ownerId !== undefined
          ? dto.ownerId
          : me.type === 'standard'
            ? me.id
            : null,
    });
    return this.findOne(account.id);
  }

  async update(id: string, dto: UpdateAccountDto) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    await assertActiveUser(this.repo.manager, dto.ownerId, me.organizationId);
    const { priceBookId, ...fields } = dto;
    const changesPriceBook =
      priceBookId !== undefined && priceBookId !== before.priceBookId;
    const priceBook = changesPriceBook
      ? await this.priceBooks.findActive(priceBookId)
      : before.priceBook;
    try {
      await this.repo.update(
        { id, organizationId: me.organizationId },
        { ...dto, updatedById: me.id },
      );
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Ya existe una cuenta con ese externalId');
      throw error;
    }
    // De la lista de precios se guarda el nombre, no el id.
    const old = { ...before, priceBookId: before.priceBook?.name };
    await this.history.recordChanges(ENTITY, old, {
      ...fields,
      priceBookId: priceBook?.name ?? null,
    });
    return this.findOne(id);
  }

  async remove(id: string) {
    const me = this.auth.requireUser();
    await this.findOne(id);
    try {
      await this.repo.manager.transaction(async (manager) => {
        await this.activities.removeFor(manager, ENTITY, id);
        await this.documents.removeFor(manager, ENTITY, id);
        await manager.delete(Account, {
          id,
          organizationId: me.organizationId,
        });
      });
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new ConflictException(
          'La cuenta tiene contactos, oportunidades o casos: elimínalos o muévelos primero',
        );
      }
      throw error;
    }
  }

  // ---------- Usados por otros módulos ----------

  /** Inserta una cuenta (en la transacción que se pase) y registra su creación. */
  async insert(
    manager: EntityManager,
    data: Partial<Account>,
  ): Promise<Account> {
    const me = this.auth.requireUser();
    try {
      const account = await manager.save(
        manager.create(Account, {
          ...data,
          organizationId: me.organizationId,
          createdById: me.id,
          updatedById: me.id,
        }),
      );
      await this.history.recordCreated(ENTITY, account, manager);
      return account;
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Ya existe una cuenta con ese externalId');
      throw error;
    }
  }

  /** Cuentas con el mismo NIT o el mismo nombre (sin importar mayúsculas). */
  findDuplicates(
    manager: EntityManager,
    organizationId: string,
    { name, taxId }: { name?: string | null; taxId?: string | null },
  ) {
    if (!name && !taxId) return Promise.resolve([]);
    return manager
      .createQueryBuilder(Account, 'account')
      .select(['account.id', 'account.name', 'account.taxId'])
      .where('account.organizationId = :org', { org: organizationId })
      .andWhere(
        new Brackets((w) => {
          if (taxId) w.orWhere('account.taxId = :taxId', { taxId });
          if (name) w.orWhere('LOWER(account.name) = LOWER(:name)', { name });
        }),
      )
      .take(5)
      .getMany();
  }
}
