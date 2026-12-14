import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { EntityManager, Repository } from 'typeorm';
import type { Paginated } from '../common/dto/pagination.dto.js';
import type { ListHistoryQueryDto } from './dto/list-history.dto.js';
import { FieldHistory } from './field-history.entity.js';

/** Campos que nunca se registran en el historial. */
const IGNORED_FIELDS = new Set([
  'id',
  'organizationId',
  'createdAt',
  'updatedAt',
  'createdById',
  'updatedById',
  'passwordHash',
]);

function toText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value as string | number | boolean);
}

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(FieldHistory)
    private readonly repo: Repository<FieldHistory>,
    private readonly auth: AuthenticationContext,
  ) {}

  /** Registra la creación de un registro. */
  async recordCreated(
    entityType: string,
    record: { id: string; organizationId: string },
    manager: EntityManager = this.repo.manager,
  ) {
    await manager.insert(FieldHistory, {
      organizationId: record.organizationId,
      entityType,
      recordId: record.id,
      field: 'created',
      changedById: this.auth.user?.id ?? null,
      via: this.auth.user?.via ?? null,
    });
  }

  /**
   * Compara el registro antes del cambio con los campos que se actualizaron
   * y guarda una fila por cada campo que realmente cambió.
   */
  async recordChanges(
    entityType: string,
    before: { id: string; organizationId: string },
    changes: object,
    manager: EntityManager = this.repo.manager,
  ) {
    const rows: Partial<FieldHistory>[] = [];
    for (const [field, newValue] of Object.entries(changes)) {
      if (newValue === undefined || IGNORED_FIELDS.has(field)) continue;
      const oldText = toText((before as Record<string, unknown>)[field]);
      const newText = toText(newValue);
      if (oldText === newText) continue;
      rows.push({
        organizationId: before.organizationId,
        entityType,
        recordId: before.id,
        field,
        oldValue: oldText,
        newValue: newText,
        changedById: this.auth.user?.id ?? null,
        via: this.auth.user?.via ?? null,
      });
    }
    if (rows.length) await manager.insert(FieldHistory, rows);
  }

  async list(
    entityType: string,
    recordId: string,
    { page, limit, search, fields, values }: ListHistoryQueryDto,
  ): Promise<Paginated<FieldHistory>> {
    const organizationId = this.auth.requireUser().organizationId;
    const qb = this.repo
      .createQueryBuilder('h')
      .leftJoin('h.changedBy', 'changedBy')
      .addSelect(['changedBy.id', 'changedBy.name'])
      .where('h.organizationId = :organizationId', { organizationId })
      .andWhere('h.entityType = :entityType', { entityType })
      .andWhere('h.recordId = :recordId', { recordId });
    if (search)
      qb.andWhere(
        `(h.oldValue ILIKE :s OR h.newValue ILIKE :s OR changedBy.name ILIKE :s OR h.via ILIKE :s
          OR h.field = ANY(:fields) OR h.oldValue = ANY(:values) OR h.newValue = ANY(:values))`,
        { s: `%${search}%`, fields: fields ?? [], values: values ?? [] },
      );
    const [data, total] = await qb
      .orderBy('h.changedAt', 'DESC')
      // Un mismo guardado registra varios campos a la vez: el id evita repetir u omitir filas entre páginas.
      .addOrderBy('h.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }
}
