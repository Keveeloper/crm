import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { In, Repository } from 'typeorm';
import type { Paginated } from '../common/dto/pagination.dto.js';
import {
  isUniqueViolation,
  withAuditUsers,
} from '../common/database/query.helpers.js';
import { HistoryService } from '../history/history.service.js';
import { Product } from '../products/product.entity.js';
import {
  CreatePriceBookDto,
  ListPriceBooksQueryDto,
  PriceBookEntryDto,
  UpdatePriceBookDto,
} from './dto/price-book.dto.js';
import { PriceBookEntry } from './price-book-entry.entity.js';
import { PriceBook } from './price-book.entity.js';

const ENTITY = 'pricebooks';

@Injectable()
export class PriceBooksService {
  constructor(
    @InjectRepository(PriceBook) private readonly repo: Repository<PriceBook>,
    private readonly auth: AuthenticationContext,
    private readonly history: HistoryService,
  ) {}

  async findAll({
    page,
    limit,
    search,
    activeOnly,
  }: ListPriceBooksQueryDto): Promise<Paginated<PriceBook>> {
    const qb = this.repo
      .createQueryBuilder('priceBook')
      .loadRelationCountAndMap('priceBook.productCount', 'priceBook.entries')
      .where('priceBook.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      });
    if (activeOnly) qb.andWhere('priceBook.isActive = true');
    if (search) qb.andWhere('priceBook.name ILIKE :s', { s: `%${search}%` });
    const [data, total] = await qb
      .orderBy('priceBook.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }

  /** La lista con sus precios y el precio base de cada producto. */
  async findOne(id: string): Promise<PriceBook> {
    const priceBook = await withAuditUsers(
      this.repo.createQueryBuilder('priceBook'),
      'priceBook',
    )
      .leftJoinAndSelect('priceBook.entries', 'entry')
      .leftJoin('entry.product', 'product')
      .addSelect(['product.id', 'product.name', 'product.price'])
      .where('priceBook.id = :id AND priceBook.organizationId = :org', {
        id,
        org: this.auth.requireUser().organizationId,
      })
      .orderBy('product.name', 'ASC')
      .getOne();
    if (!priceBook)
      throw new NotFoundException('Lista de precios no encontrada');
    return priceBook;
  }

  async create(dto: CreatePriceBookDto) {
    const me = this.auth.requireUser();
    const priceBook = await this.handleDuplicates(() =>
      this.repo.save(
        this.repo.create({
          ...dto,
          organizationId: me.organizationId,
          createdById: me.id,
          updatedById: me.id,
        }),
      ),
    );
    await this.history.recordCreated(ENTITY, priceBook);
    return this.findOne(priceBook.id);
  }

  async update(id: string, dto: UpdatePriceBookDto) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    await this.handleDuplicates(() =>
      this.repo.update(
        { id, organizationId: me.organizationId },
        { ...dto, updatedById: me.id },
      ),
    );
    await this.history.recordChanges(ENTITY, before, dto);
    return this.findOne(id);
  }

  /** Reemplaza los precios de la lista. El historial guarda cada precio que cambió. */
  async replaceEntries(id: string, entries: PriceBookEntryDto[]) {
    const { id: userId, organizationId } = this.auth.requireUser();
    await this.findOne(id);
    await this.repo.manager.transaction(async (manager) => {
      // Bloquea la lista: dos personas guardando a la vez no mezclan sus precios.
      await manager.update(
        PriceBook,
        { id, organizationId },
        { updatedById: userId },
      );
      const before = await manager.findBy(PriceBookEntry, { priceBookId: id });
      const ids = [...entries, ...before].map((entry) => entry.productId);
      const products = await manager.find(Product, {
        select: { id: true, name: true },
        where: { id: In(ids), organizationId },
      });
      if (entries.some((e) => !products.some((p) => p.id === e.productId)))
        throw new BadRequestException('Un producto de la lista no existe');

      await manager.delete(PriceBookEntry, { priceBookId: id });
      if (entries.length)
        await manager.insert(
          PriceBookEntry,
          entries.map(({ productId, price }) => ({
            priceBookId: id,
            productId,
            price,
          })),
        );
      for (const product of products) {
        const priceIn = (list: PriceBookEntryDto[]) => {
          const entry = list.find((e) => e.productId === product.id);
          return entry ? `${product.name}: ${entry.price}` : null;
        };
        const old = { id, organizationId, price: priceIn(before) };
        await this.history.recordChanges(
          ENTITY,
          old,
          { price: priceIn(entries) },
          manager,
        );
      }
    });
    return this.findOne(id);
  }

  /** Las cuentas y cotizaciones que la usan quedan sin lista; lo ya cotizado no cambia. */
  async remove(id: string) {
    const { organizationId } = await this.findOne(id);
    await this.repo.delete({ id, organizationId });
  }

  // ---------- Usados por otros módulos ----------

  /** La lista, si existe y está activa; si no, 400. */
  async findActive(id: string | null | undefined): Promise<PriceBook | null> {
    if (!id) return null;
    const priceBook = await this.repo.findOneBy({
      id,
      organizationId: this.auth.requireUser().organizationId,
      isActive: true,
    });
    if (!priceBook)
      throw new BadRequestException(
        'La lista de precios no existe o está inactiva',
      );
    return priceBook;
  }

  /** Precio especial de cada producto (por id). */
  async pricesOf(priceBookId: string | null): Promise<Map<string, number>> {
    if (!priceBookId) return new Map();
    const entries = await this.repo.manager.findBy(PriceBookEntry, {
      priceBookId,
      priceBook: { organizationId: this.auth.requireUser().organizationId },
    });
    return new Map(entries.map((e) => [e.productId, e.price]));
  }

  private async handleDuplicates<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException(
          'Ya existe una lista de precios con ese nombre',
        );
      throw error;
    }
  }
}
