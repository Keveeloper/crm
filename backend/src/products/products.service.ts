import { isDeepStrictEqual } from 'node:util';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { Repository } from 'typeorm';
import type { Paginated } from '../common/dto/pagination.dto.js';
import {
  isUniqueViolation,
  withAuditUsers,
} from '../common/database/query.helpers.js';
import { HistoryService } from '../history/history.service.js';
import {
  CreateProductDto,
  ListProductsQueryDto,
  UpdateProductDto,
} from './dto/product.dto.js';
import { Product } from './product.entity.js';

const ENTITY = 'products';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly repo: Repository<Product>,
    private readonly auth: AuthenticationContext,
    private readonly history: HistoryService,
  ) {}

  async findAll(query: ListProductsQueryDto): Promise<Paginated<Product>> {
    const { page, limit, search, family, activeOnly } = query;
    const qb = this.repo
      .createQueryBuilder('product')
      .where('product.organizationId = :org', {
        org: this.auth.requireUser().organizationId,
      });
    if (family) qb.andWhere('product.family = :family', { family });
    if (activeOnly) qb.andWhere('product.isActive = true');
    if (search)
      qb.andWhere('(product.name ILIKE :s OR product.code ILIKE :s)', {
        s: `%${search}%`,
      });
    const [data, total] = await qb
      .orderBy('product.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Product> {
    const product = await withAuditUsers(
      this.repo.createQueryBuilder('product'),
      'product',
    )
      .addSelect('product.proposal')
      .where('product.id = :id AND product.organizationId = :org', {
        id,
        org: this.auth.requireUser().organizationId,
      })
      .getOne();
    if (!product) throw new NotFoundException('Producto no encontrado');
    return product;
  }

  async create(dto: CreateProductDto) {
    const me = this.auth.requireUser();
    const product = await this.handleDuplicates(() =>
      this.repo.save(
        this.repo.create({
          ...dto,
          organizationId: me.organizationId,
          createdById: me.id,
          updatedById: me.id,
        }),
      ),
    );
    await this.history.recordCreated(ENTITY, product);
    return this.findOne(product.id);
  }

  async update(id: string, dto: UpdateProductDto) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    await this.handleDuplicates(() =>
      this.repo.update(
        { id, organizationId: me.organizationId },
        { ...dto, updatedById: me.id },
      ),
    );
    const after = await this.findOne(id);
    const { proposal, ...fields } = dto;
    // El contenido de la propuesta es largo: en el historial solo queda que cambió.
    const proposalChanged =
      proposal !== undefined &&
      !isDeepStrictEqual(before.proposal, after.proposal);
    await this.history.recordChanges(
      ENTITY,
      Object.assign({}, before, { proposal: null }),
      {
        ...fields,
        ...(proposalChanged && { proposal: proposal ? 'updated' : 'removed' }),
      },
    );
    return after;
  }

  /** Las cotizaciones guardan una copia del producto: borrarlo no las afecta. */
  async remove(id: string) {
    const { organizationId } = await this.findOne(id);
    await this.repo.delete({ id, organizationId });
  }

  private async handleDuplicates<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException(
          'Ya existe un producto con ese código o externalId',
        );
      throw error;
    }
  }
}
