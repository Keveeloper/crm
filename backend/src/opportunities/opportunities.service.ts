import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import {
  EntityManager,
  Not,
  Repository,
  type SelectQueryBuilder,
} from 'typeorm';
import { ActivitiesService } from '../activities/activities.service.js';
import type { Paginated } from '../common/dto/pagination.dto.js';
import {
  isForeignKeyViolation,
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
import { QuoteItem } from '../quotes/quote-item.entity.js';
import { Quote } from '../quotes/quote.entity.js';
import {
  CreateOpportunityDto,
  ListOpportunitiesQueryDto,
  UpdateOpportunityDto,
} from './dto/opportunity.dto.js';
import { OpportunityItem } from './opportunity-item.entity.js';
import {
  OPPORTUNITY_STAGES,
  Opportunity,
  type OpportunityType,
  STAGE_PROBABILITY,
  isClosedStage,
} from './opportunity.entity.js';

const ENTITY = 'opportunities';
const BOARD_LIMIT = 50;
const BOARD_CLOSED_DAYS = 30;
const TIME_ZONE = 'America/Bogota';

@Injectable()
export class OpportunitiesService {
  constructor(
    @InjectRepository(Opportunity)
    private readonly repo: Repository<Opportunity>,
    private readonly auth: AuthenticationContext,
    private readonly history: HistoryService,
    private readonly activities: ActivitiesService,
  ) {}

  // ---------- Consultas ----------

  async findAll(
    query: ListOpportunitiesQueryDto,
  ): Promise<Paginated<Opportunity>> {
    const { page, limit } = query;
    const [data, total] = await this.filtered(query)
      .orderBy('opportunity.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }

  /**
   * Tablero kanban: cada etapa con su cantidad, su valor total y sus oportunidades (máx. 50).
   * En Ganada y Perdida solo se incluyen las cerradas en los últimos 30 días.
   */
  board(query: ListOpportunitiesQueryDto) {
    return Promise.all(
      OPPORTUNITY_STAGES.map(async (stage) => {
        const qb = this.filtered({ ...query, stage });
        if (isClosedStage(stage))
          qb.andWhere(
            `opportunity.closedAt >= now() - interval '${BOARD_CLOSED_DAYS} days'`,
          );
        const totals = await qb
          .clone()
          .select('COUNT(*)::int', 'count')
          .addSelect('COALESCE(SUM(opportunity.amount), 0)::float', 'amount')
          .getRawOne<{ count: number; amount: number }>();
        const items = await qb
          .orderBy('opportunity.closeDate', 'ASC', 'NULLS LAST')
          .addOrderBy('opportunity.createdAt', 'DESC')
          .take(BOARD_LIMIT)
          .getMany();
        return {
          stage,
          count: totals?.count ?? 0,
          amount: totals?.amount ?? 0,
          items,
        };
      }),
    );
  }

  /** Indicadores del inicio: oportunidades abiertas y lo ganado en el mes (hora de Colombia). */
  async stats() {
    const monthStart = `date_trunc('month', now() AT TIME ZONE '${TIME_ZONE}') AT TIME ZONE '${TIME_ZONE}'`;
    const open = `o.stage NOT IN ('won', 'lost')`;
    const won = `o.stage = 'won' AND o.closedAt >= ${monthStart}`;
    const sum = (where: string) =>
      `COALESCE(SUM(o.amount) FILTER (WHERE ${where}), 0)::float`;
    return this.repo
      .createQueryBuilder('o')
      .select(`COUNT(*) FILTER (WHERE ${open})::int`, 'openCount')
      .addSelect(sum(open), 'openAmount')
      .addSelect(`COUNT(*) FILTER (WHERE ${won})::int`, 'wonCount')
      .addSelect(sum(won), 'wonAmount')
      .addSelect(sum(`${won} AND o.type = 'renewal'`), 'wonRenewalAmount')
      .where('o.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      })
      .getRawOne<
        Record<
          | 'openCount'
          | 'openAmount'
          | 'wonCount'
          | 'wonAmount'
          | 'wonRenewalAmount',
          number
        >
      >();
  }

  async findOne(id: string): Promise<Opportunity> {
    const opportunity = await withAuditUsers(this.baseQuery(), 'opportunity')
      .leftJoin('opportunity.syncedQuote', 'syncedQuote')
      .addSelect(['syncedQuote.id', 'syncedQuote.number'])
      .leftJoinAndSelect('opportunity.items', 'item')
      .andWhere('opportunity.id = :id', { id })
      .orderBy('item.position', 'ASC')
      .getOne();
    if (!opportunity) throw new NotFoundException('Oportunidad no encontrada');
    return opportunity;
  }

  // ---------- Escritura ----------

  async create(dto: CreateOpportunityDto) {
    const me = this.auth.requireUser();
    const manager = this.repo.manager;
    await assertRelatedExists(
      manager,
      'accounts',
      dto.accountId,
      me.organizationId,
    );
    await assertContactOfAccount(
      manager,
      dto.contactId,
      dto.accountId,
      me.organizationId,
    );
    await assertActiveUser(manager, dto.ownerId, me.organizationId);
    if (dto.stage === 'won') await this.assertCanWin(dto.type);
    const opportunity = await this.insert(manager, {
      ...dto,
      ownerId:
        dto.ownerId !== undefined
          ? dto.ownerId
          : me.type === 'standard'
            ? me.id
            : null,
    });
    return this.findOne(opportunity.id);
  }

  async update(id: string, dto: UpdateOpportunityDto) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    const accountId = dto.accountId ?? before.accountId;
    if (dto.accountId)
      await assertRelatedExists(
        this.repo.manager,
        'accounts',
        accountId,
        me.organizationId,
      );
    if (dto.accountId || dto.contactId)
      await assertContactOfAccount(
        this.repo.manager,
        dto.contactId !== undefined ? dto.contactId : before.contactId,
        accountId,
        me.organizationId,
      );
    await assertActiveUser(this.repo.manager, dto.ownerId, me.organizationId);

    if (
      before.syncedQuoteId &&
      dto.amount !== undefined &&
      dto.amount !== before.amount
    )
      throw new ConflictException(
        'El valor lo define la cotización sincronizada',
      );
    if (dto.stage === 'won' && before.stage !== 'won')
      await this.assertCanWin(dto.type ?? before.type, id);

    const changes = { ...dto, ...this.stageChanges(dto, before) };
    try {
      await this.repo.update(
        { id, organizationId: me.organizationId },
        { ...changes, updatedById: me.id },
      );
    } catch (error) {
      throw this.translate(error);
    }
    await this.history.recordChanges(ENTITY, before, changes);
    return this.findOne(id);
  }

  async remove(id: string) {
    const me = this.auth.requireUser();
    await this.findOne(id);
    try {
      await this.repo.manager.transaction(async (manager) => {
        await this.activities.removeFor(manager, ENTITY, id);
        await manager.delete(Opportunity, {
          id,
          organizationId: me.organizationId,
        });
      });
    } catch (error) {
      if (isForeignKeyViolation(error))
        throw new ConflictException(
          'La oportunidad tiene cotizaciones: elimínalas primero',
        );
      throw error;
    }
  }

  // ---------- Usados por otros módulos ----------

  /** Inserta una oportunidad (en la transacción que se pase) y registra su creación. */
  async insert(
    manager: EntityManager,
    data: Partial<Opportunity>,
  ): Promise<Opportunity> {
    const me = this.auth.requireUser();
    try {
      const opportunity = await manager.save(
        manager.create(Opportunity, {
          ...data,
          ...this.stageChanges(data),
          organizationId: me.organizationId,
          createdById: me.id,
          updatedById: me.id,
        }),
      );
      await this.history.recordCreated(ENTITY, opportunity, manager);
      return opportunity;
    } catch (error) {
      throw this.translate(error);
    }
  }

  /** Sincroniza la cotización: la oportunidad toma sus productos y su valor sin IVA. */
  async syncQuote(
    manager: EntityManager,
    quote: Pick<Quote, 'id' | 'opportunityId'>,
  ) {
    const before = await this.lockForSync(manager, quote.opportunityId);
    const accepted = await manager.findOneBy(Quote, {
      opportunityId: before.id,
      status: 'accepted',
      id: Not(quote.id),
    });
    if (accepted)
      throw new ConflictException(
        `La oportunidad se vende con ${accepted.number}, que ya fue aceptada`,
      );
    // La sincronizada ya está al día: cada cambio suyo llega a la oportunidad.
    if (before.syncedQuoteId === quote.id) return;
    this.assertNotWon(before);
    await this.copyQuote(manager, before, quote.id);
  }

  /** Si la cotización es la sincronizada, lleva sus cambios a la oportunidad. */
  async refreshSyncedQuote(
    manager: EntityManager,
    quote: Pick<Quote, 'id' | 'opportunityId'>,
  ) {
    const before = await this.lockForSync(manager, quote.opportunityId);
    if (before.syncedQuoteId !== quote.id) return;
    this.assertNotWon(before);
    await this.copyQuote(manager, before, quote.id);
  }

  /** Deja de sincronizarla. La oportunidad conserva los productos y el valor que tenía. */
  async unsyncQuote(
    manager: EntityManager,
    quote: Pick<Quote, 'id' | 'number' | 'opportunityId'>,
  ) {
    const me = this.auth.requireUser();
    const before = await this.lockForSync(manager, quote.opportunityId);
    if (before.syncedQuoteId !== quote.id) return;
    this.assertNotWon(before);
    await manager.update(
      Opportunity,
      { id: before.id },
      { syncedQuoteId: null, updatedById: me.id },
    );
    await this.history.recordChanges(
      ENTITY,
      { ...before, syncedQuoteId: quote.number } as Opportunity,
      { syncedQuoteId: null },
      manager,
    );
  }

  /** 409 si la oportunidad ya está ganada: la cotización con la que se ganó no cambia. */
  async assertQuoteCanChange(
    manager: EntityManager,
    quote: Pick<Quote, 'opportunityId'>,
  ) {
    this.assertNotWon(await this.lockForSync(manager, quote.opportunityId));
  }

  // ---------- Internos ----------

  /** El valor de una ganada ya cuenta en los informes: para corregirlo hay que reabrirla. */
  private assertNotWon(opportunity: Opportunity) {
    if (opportunity.stage === 'won')
      throw new ConflictException(
        'La oportunidad ya está ganada: para cambiar su cotización, primero regrésala a una etapa abierta',
      );
  }

  /** Bloquea la oportunidad para que dos sincronizaciones a la vez no mezclen sus productos. */
  private lockForSync(manager: EntityManager, id: string) {
    return manager.findOneOrFail(Opportunity, {
      where: { id, organizationId: this.auth.requireUser().organizationId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  private async copyQuote(
    manager: EntityManager,
    before: Opportunity,
    quoteId: string,
  ) {
    const me = this.auth.requireUser();
    const quote = await manager.findOneByOrFail(Quote, { id: quoteId });
    const previous =
      before.syncedQuoteId &&
      (await manager.findOneBy(Quote, { id: before.syncedQuoteId }));
    const items = await manager.find(QuoteItem, {
      where: { quoteId },
      order: { position: 'ASC' },
    });
    const amount = Number((quote.subtotal - quote.discount).toFixed(2));
    await manager.update(
      Opportunity,
      { id: before.id },
      { syncedQuoteId: quoteId, amount, updatedById: me.id },
    );
    await manager.delete(OpportunityItem, { opportunityId: before.id });
    if (items.length)
      await manager.insert(
        OpportunityItem,
        items.map(({ id: _id, quoteId: _quoteId, ...line }) => ({
          ...line,
          opportunityId: before.id,
        })),
      );
    // En el historial va el número de la cotización, no su id.
    await this.history.recordChanges(
      ENTITY,
      {
        ...before,
        syncedQuoteId: previous ? previous.number : null,
      } as Opportunity,
      { syncedQuoteId: quote.number, amount },
      manager,
    );
  }

  /**
   * 409 si no tiene una cotización aceptada. Las renovaciones que registra una integración
   * no la necesitan: el SaaS las crea cuando ya están pagadas.
   */
  private async assertCanWin(type?: OpportunityType, id?: string) {
    const me = this.auth.requireUser();
    if (me.type === 'integration' && type === 'renewal') return;
    const hasAcceptedQuote =
      !!id &&
      (await this.repo.manager.existsBy(Quote, {
        opportunityId: id,
        organizationId: me.organizationId,
        status: 'accepted',
      }));
    if (!hasAcceptedQuote)
      throw new ConflictException(
        'La oportunidad necesita al menos una cotización aceptada',
      );
  }

  /** Probabilidad, fecha de cierre y motivo de pérdida que corresponden a la etapa. */
  private stageChanges(
    data: Partial<Opportunity>,
    before?: Opportunity,
  ): Partial<Opportunity> {
    const stage = data.stage ?? before?.stage ?? 'qualify';
    const changed = stage !== before?.stage;
    const closed = isClosedStage(stage);
    const changes: Partial<Opportunity> = {};
    if (closed || (changed && data.probability === undefined))
      changes.probability = STAGE_PROBABILITY[stage];
    if (changed) changes.closedAt = closed ? new Date() : null;
    if (stage !== 'lost') changes.lostReason = null;
    return changes;
  }

  private translate(error: unknown) {
    return isUniqueViolation(error)
      ? new ConflictException('Ya existe una oportunidad con ese externalId')
      : error;
  }

  private filtered({
    search,
    stage,
    type,
    accountId,
    ownerId,
    closeFrom,
    closeTo,
  }: ListOpportunitiesQueryDto): SelectQueryBuilder<Opportunity> {
    const qb = this.baseQuery();
    if (stage) qb.andWhere('opportunity.stage = :stage', { stage });
    if (type) qb.andWhere('opportunity.type = :type', { type });
    if (accountId)
      qb.andWhere('opportunity.accountId = :accountId', { accountId });
    if (ownerId)
      qb.andWhere('opportunity.ownerId = :ownerId', {
        ownerId: ownerId === 'me' ? this.auth.requireUser().id : ownerId,
      });
    if (closeFrom)
      qb.andWhere('opportunity.closeDate >= :closeFrom', { closeFrom });
    if (closeTo) qb.andWhere('opportunity.closeDate <= :closeTo', { closeTo });
    if (search)
      qb.andWhere('(opportunity.name ILIKE :s OR account.name ILIKE :s)', {
        s: `%${search}%`,
      });
    return qb;
  }

  private baseQuery() {
    return withOwner(this.repo.createQueryBuilder('opportunity'), 'opportunity')
      .leftJoin('opportunity.account', 'account')
      .addSelect(['account.id', 'account.name'])
      .leftJoin('opportunity.contact', 'contact')
      .addSelect(['contact.id', 'contact.name'])
      .where('opportunity.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      });
  }
}
