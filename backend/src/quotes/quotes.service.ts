import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { EntityManager, In, Repository } from 'typeorm';
import type { Paginated } from '../common/dto/pagination.dto.js';
import {
  isUniqueViolation,
  withAuditUsers,
} from '../common/database/query.helpers.js';
import { assertRelatedExists } from '../common/database/related-record.js';
import { canSendMail } from '../common/mail/branded-mail.js';
import { HistoryService } from '../history/history.service.js';
import { OpportunitiesService } from '../opportunities/opportunities.service.js';
import { Opportunity } from '../opportunities/opportunity.entity.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { PriceBooksService } from '../pricebooks/price-books.service.js';
import { QuoteTemplatesService } from '../quote-templates/quote-templates.service.js';
import { Product } from '../products/product.entity.js';
import { User } from '../users/user.entity.js';
import {
  CreateQuoteDto,
  ListQuotesQueryDto,
  QuoteItemDto,
  UpdateQuoteDto,
} from './dto/quote.dto.js';
import type { SendQuoteDto } from './dto/send-quote.dto.js';
import { QuoteItem } from './quote-item.entity.js';
import { quotePdf } from './quote-pdf.js';
import { QuoteMail } from './quote.mail.js';
import { quoteTotals } from './quote-totals.js';
import { QUOTE_TRANSITIONS, Quote, type QuoteStatus } from './quote.entity.js';

const ENTITY = 'quotes';
const MAX_TOTAL = 99_999_999_999;

@Injectable()
export class QuotesService {
  constructor(
    @InjectRepository(Quote) private readonly repo: Repository<Quote>,
    private readonly auth: AuthenticationContext,
    private readonly history: HistoryService,
    private readonly opportunities: OpportunitiesService,
    private readonly organizations: OrganizationsService,
    private readonly priceBooks: PriceBooksService,
    private readonly templates: QuoteTemplatesService,
    private readonly mailer: Mailer,
    private readonly config: ConfigService,
  ) {}

  async findAll(query: ListQuotesQueryDto): Promise<Paginated<Quote>> {
    const { page, limit, search, status, opportunityId } = query;
    const qb = this.baseQuery();
    if (status) qb.andWhere('quote.status = :status', { status });
    if (opportunityId)
      qb.andWhere('quote.opportunityId = :opportunityId', { opportunityId });
    if (search)
      qb.andWhere(
        '(quote.number ILIKE :s OR opportunity.name ILIKE :s OR account.name ILIKE :s)',
        { s: `%${search}%` },
      );
    const [data, total] = await qb
      .orderBy('quote.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Quote> {
    const quote = await withAuditUsers(this.baseQuery(), 'quote')
      .leftJoinAndSelect('quote.items', 'item')
      .andWhere('quote.id = :id', { id })
      .orderBy('item.position', 'ASC')
      .getOne();
    if (!quote) throw new NotFoundException('Cotización no encontrada');
    return quote;
  }

  async create(dto: CreateQuoteDto) {
    const me = this.auth.requireUser();
    const { items = [], ...data } = dto;
    await assertRelatedExists(
      this.repo.manager,
      'opportunities',
      dto.opportunityId,
      me.organizationId,
    );
    const priceBook =
      dto.priceBookId !== undefined
        ? await this.priceBooks.findActive(dto.priceBookId)
        : await this.accountPriceBook(dto.opportunityId);
    const priceBookId = priceBook?.id ?? null;
    const lines = await this.resolveItems(items, priceBookId);
    const id = await this.repo.manager.transaction(async (manager) => {
      const quote = await manager.save(
        manager.create(Quote, {
          ...data,
          ...this.totals(lines),
          priceBookId,
          number: await this.organizations.nextNumber(manager, 'quote'),
          organizationId: me.organizationId,
          createdById: me.id,
          updatedById: me.id,
        }),
      );
      await this.saveItems(manager, quote.id, lines);
      await this.history.recordCreated(ENTITY, quote, manager);
      return quote.id;
    });
    return this.findOne(id);
  }

  async update(id: string, dto: UpdateQuoteDto) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    const { items, ...data } = dto;
    const changesPriceBook =
      dto.priceBookId !== undefined && dto.priceBookId !== before.priceBookId;
    const priceBook = changesPriceBook
      ? await this.priceBooks.findActive(dto.priceBookId)
      : before.priceBook;
    const lines =
      items && (await this.resolveItems(items, priceBook?.id ?? null));
    const changes = { ...data, ...(lines && this.totals(lines)) };

    await this.repo.manager.transaction(async (manager) => {
      // La condición de estado evita editar una cotización que se envió al mismo tiempo.
      const { affected } = await manager.update(
        Quote,
        { id, organizationId: me.organizationId, status: 'draft' },
        { ...changes, updatedById: me.id },
      );
      if (!affected)
        throw new ConflictException(
          'Solo se puede editar una cotización en borrador',
        );
      if (lines) {
        await manager.delete(QuoteItem, { quoteId: id });
        await this.saveItems(manager, id, lines);
        await this.opportunities.refreshSyncedQuote(manager, before);
      }
      // De la lista de precios se guarda el nombre, no el id.
      const old = { ...before, priceBookId: before.priceBook?.name };
      await this.history.recordChanges(
        ENTITY,
        old,
        { ...changes, priceBookId: priceBook?.name ?? null },
        manager,
      );
    });
    return this.findOne(id);
  }

  /** Cambia el estado. La aceptada es la que se vende: queda sincronizada con la oportunidad. */
  async updateStatus(id: string, status: QuoteStatus) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    if (before.status === status) return before;
    if (!QUOTE_TRANSITIONS[before.status].includes(status))
      throw new ConflictException(
        'La cotización no puede pasar a ese estado desde el actual',
      );
    if (status !== 'draft' && !before.items?.length)
      throw new BadRequestException('La cotización no tiene productos');

    try {
      await this.repo.manager.transaction(async (manager) => {
        const { affected } = await manager.update(
          Quote,
          { id, organizationId: me.organizationId, status: before.status },
          { status, updatedById: me.id },
        );
        if (!affected)
          throw new ConflictException(
            'Alguien más cambió la cotización: recárgala e inténtalo de nuevo',
          );
        if (before.status === 'accepted')
          await this.opportunities.assertQuoteCanChange(manager, before);
        await this.history.recordChanges(ENTITY, before, { status }, manager);
        if (status === 'accepted')
          await this.opportunities.syncQuote(manager, before);
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException(
          'La oportunidad ya tiene una cotización aceptada',
        );
      throw error;
    }
    return this.findOne(id);
  }

  /** La oportunidad toma los productos y el valor de esta cotización, y los seguirá si cambian. */
  async sync(id: string) {
    const quote = await this.findOne(id);
    if (!quote.items?.length)
      throw new BadRequestException('La cotización no tiene productos');
    await this.repo.manager.transaction((manager) =>
      this.opportunities.syncQuote(manager, quote),
    );
    return this.findOne(id);
  }

  async unsync(id: string) {
    const quote = await this.findOne(id);
    if (quote.status === 'accepted')
      throw new ConflictException(
        'Es la cotización aceptada: define lo que se vende en la oportunidad',
      );
    await this.repo.manager.transaction((manager) =>
      this.opportunities.unsyncQuote(manager, quote),
    );
    return this.findOne(id);
  }

  async remove(id: string) {
    const quote = await this.findOne(id);
    await this.repo.manager.transaction(async (manager) => {
      await this.opportunities.unsyncQuote(manager, quote);
      await manager.delete(Quote, {
        id,
        organizationId: quote.organizationId,
      });
    });
  }

  /** Con la plantilla elegida o, si no se elige, con la predeterminada. */
  async pdf(id: string, templateId?: string) {
    const quote = await this.findOne(id);
    const organization = await this.organizations.findCurrentWithLogo();
    const design = await this.templates.designFor(templateId);
    return {
      number: quote.number,
      file: await quotePdf(quote, organization, design),
    };
  }

  /**
   * Envía la cotización al cliente con el PDF de la plantilla elegida. Las respuestas le
   * llegan a quien la envía. Si estaba en borrador, pasa a enviada.
   */
  async send(id: string, dto: SendQuoteDto) {
    if (!canSendMail(this.config))
      throw new ServiceUnavailableException(
        'El envío de correos no está configurado',
      );
    const me = this.auth.requireUser();
    const quote = await this.findOne(id);
    if (!quote.items?.length)
      throw new BadRequestException('La cotización no tiene productos');
    const seller = await this.repo.manager.findOneByOrFail(User, { id: me.id });
    const organization = await this.organizations.findCurrentWithLogo();
    const design = await this.templates.designFor(dto.templateId);
    const pdf = await quotePdf(quote, organization, design);
    const to = [...new Set(dto.to)];

    await this.mailer.send(QuoteMail, {
      to,
      bcc: dto.copyMe ? seller.email : undefined,
      data: {
        subject: dto.subject.trim(),
        message: dto.message,
        organization: organization.name,
        logo: organization.logo,
        number: quote.number,
        total: quote.total,
        validUntil: quote.validUntil,
        seller: { name: seller.name, email: seller.email },
        pdf,
      },
    });

    // En el historial queda a quién se envió.
    await this.history.recordChanges(ENTITY, quote, { sentTo: to.join(', ') });
    if (quote.status === 'draft')
      try {
        await this.updateStatus(id, 'sent');
      } catch (error) {
        // El correo ya salió: si alguien cambió el estado al mismo tiempo, se deja el suyo.
        if (!(error instanceof ConflictException)) throw error;
      }
    return this.findOne(id);
  }

  // ---------- Internos ----------

  /** Lista de precios de la cuenta de la oportunidad, si está activa. */
  private async accountPriceBook(opportunityId: string) {
    const opportunity = await this.repo.manager.findOne(Opportunity, {
      where: { id: opportunityId },
      relations: { account: { priceBook: true } },
    });
    const priceBook = opportunity?.account?.priceBook;
    return priceBook?.isActive ? priceBook : null;
  }

  /** Completa cada línea con los datos de su producto. */
  private async resolveItems(
    items: QuoteItemDto[],
    priceBookId: string | null,
  ): Promise<Partial<QuoteItem>[]> {
    const { organizationId } = this.auth.requireUser();
    const ids = items.flatMap((i) => i.productId ?? []);
    const prices = await this.priceBooks.pricesOf(priceBookId);
    const products = new Map(
      ids.length
        ? (
            await this.repo.manager.findBy(Product, {
              id: In(ids),
              organizationId,
            })
          ).map((p) => [p.id, p])
        : [],
    );
    return items.map((item, position) => {
      const product = item.productId ? products.get(item.productId) : undefined;
      const line = `Línea ${position + 1}`;
      if (item.productId && !product)
        throw new BadRequestException(`${line}: el producto no existe`);
      const name = item.name ?? product?.name;
      const unitPrice =
        item.unitPrice ??
        (product && (prices.get(product.id) ?? product.price));
      if (name === undefined || unitPrice === undefined)
        throw new BadRequestException(
          `${line}: indica un producto, o el nombre y el precio`,
        );
      return {
        position,
        productId: product?.id ?? null,
        name,
        description:
          item.description !== undefined
            ? item.description
            : (product?.description ?? null),
        quantity: item.quantity,
        unitPrice,
        billingPeriod:
          item.billingPeriod ?? product?.billingPeriod ?? 'one_time',
        condition: item.condition ?? null,
        discountRate: item.discountRate ?? 0,
        taxRate: item.taxRate ?? product?.taxRate ?? 0,
      };
    });
  }

  private totals(lines: Partial<QuoteItem>[]) {
    const totals = quoteTotals(lines as QuoteItem[]);
    if (totals.total > MAX_TOTAL)
      throw new BadRequestException('El total de la cotización es muy alto');
    return totals;
  }

  private async saveItems(
    manager: EntityManager,
    quoteId: string,
    lines: Partial<QuoteItem>[],
  ) {
    if (lines.length)
      await manager.insert(
        QuoteItem,
        lines.map((line) => ({ ...line, quoteId })),
      );
  }

  private baseQuery() {
    return this.repo
      .createQueryBuilder('quote')
      .leftJoin('quote.opportunity', 'opportunity')
      .addSelect([
        'opportunity.id',
        'opportunity.name',
        'opportunity.stage',
        'opportunity.syncedQuoteId',
      ])
      .leftJoin('opportunity.account', 'account')
      .addSelect([
        'account.id',
        'account.name',
        'account.taxIdType',
        'account.taxId',
        'account.address',
        'account.city',
        'account.phone',
        'account.email',
      ])
      .leftJoin('quote.priceBook', 'priceBook')
      .addSelect(['priceBook.id', 'priceBook.name'])
      .leftJoin('opportunity.contact', 'contact')
      .addSelect(['contact.id', 'contact.name', 'contact.email'])
      .where('quote.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      });
  }
}
