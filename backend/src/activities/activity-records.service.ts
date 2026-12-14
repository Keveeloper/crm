import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import { withAuditUsers } from '../common/database/query.helpers.js';
import {
  findRelatedNames,
  RELATED_NAME_MATCHES,
  RELATED_TYPES,
} from '../common/database/related-record.js';
import type {
  PaginationQueryDto,
  Paginated,
} from '../common/dto/pagination.dto.js';
import { hasPermission } from '../common/permissions/permissions.js';
import {
  ActivitiesService,
  type ActivityChanges,
} from './activities.service.js';
import { Activity, type ActivityType } from './activity.entity.js';
import type { ListLogsQueryDto } from './dto/list-logs-query.dto.js';

/** Actividad con el nombre del registro al que está ligada. */
export type ActivityView = Activity & { relatedName: string | null };

/**
 * Base de los módulos de tareas, llamadas y notas: consulta las actividades de un tipo.
 * Guardar y borrar pasa por ActivitiesService, que aplica las mismas reglas que el
 * panel "Actividad" de cada registro.
 */
@Injectable()
export abstract class ActivityRecordsService {
  protected abstract readonly type: ActivityType;
  protected abstract readonly notFound: string;

  constructor(
    @InjectRepository(Activity) protected readonly repo: Repository<Activity>,
    protected readonly auth: AuthenticationContext,
    protected readonly activities: ActivitiesService,
  ) {}

  async findOne(id: string): Promise<ActivityView> {
    const activity = await withAuditUsers(this.visibleQuery(), 'a')
      .andWhere('a.id = :id', { id })
      .getOne();
    if (!activity) throw new NotFoundException(this.notFound);
    return (await this.withRelatedNames([activity]))[0];
  }

  async update(id: string, dto: ActivityChanges) {
    await this.findOne(id);
    return this.activities.update(id, dto);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.activities.remove(id);
  }

  // ---------- Internos ----------

  /** Llamadas y notas: lo más reciente primero. */
  protected listLogs({ relatedType, mine, ...query }: ListLogsQueryDto) {
    const qb = this.visibleQuery()
      .leftJoin('a.createdBy', 'createdBy')
      .addSelect(['createdBy.id', 'createdBy.name']);
    if (relatedType)
      qb.andWhere('a.relatedType = :relatedType', { relatedType });
    if (mine) qb.andWhere('(a.createdById = :me OR a.assignedToId = :me)');
    return this.paginate(
      qb
        .addSelect('COALESCE(a.dueAt, a.createdAt)', 'happened_at')
        .orderBy('happened_at', 'DESC')
        .addOrderBy('a.id', 'ASC'),
      query,
    );
  }

  /** Busca en el asunto, la descripción y el nombre del registro relacionado. */
  protected async paginate(
    qb: SelectQueryBuilder<Activity>,
    { page, limit, search }: PaginationQueryDto,
  ): Promise<Paginated<ActivityView>> {
    if (search)
      qb.andWhere(
        `(a.subject ILIKE :s OR a.description ILIKE :s OR ${RELATED_NAME_MATCHES})`,
        { s: `%${search}%` },
      );
    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data: await this.withRelatedNames(items), total, page, limit };
  }

  /** Las generales (sin registro), las de registros que el usuario puede ver y las asignadas a él. */
  protected visibleQuery() {
    const me = this.auth.requireUser();
    return this.repo
      .createQueryBuilder('a')
      .leftJoin('a.assignedTo', 'assignedTo')
      .addSelect(['assignedTo.id', 'assignedTo.name'])
      .where('a.organizationId = :org AND a.type = :type', {
        org: me.organizationId,
        type: this.type,
      })
      .andWhere(
        '(a.relatedType IS NULL OR a.relatedType = ANY(:types) OR a.assignedToId = :me)',
        {
          types: RELATED_TYPES.filter((type) =>
            hasPermission(me, type, 'view'),
          ),
          me: me.id,
        },
      );
  }

  private async withRelatedNames(items: Activity[]): Promise<ActivityView[]> {
    const names = await findRelatedNames(this.repo.manager, items);
    return items.map((item) => ({
      ...item,
      relatedName: names.get(item.relatedId ?? '') ?? null,
    }));
  }
}
