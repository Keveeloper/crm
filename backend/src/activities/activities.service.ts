import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { EntityManager, Repository } from 'typeorm';
import {
  assertActiveUser,
  assertRelatedExists,
  findRelatedNames,
  type RelatedType,
} from '../common/database/related-record.js';
import { assertPermission } from '../common/permissions/assert-permission.js';
import { HistoryService } from '../history/history.service.js';
import {
  Activity,
  type TaskPriority,
  type TaskStatus,
} from './activity.entity.js';
import { CreateActivityDto, UpdateActivityDto } from './dto/activity.dto.js';

/** Las tareas también llevan historial, con la misma clave de su módulo de permisos. */
const TASKS = 'tasks';

/** Lo que el módulo de tareas agrega a una actividad. */
interface TaskFields {
  status?: TaskStatus;
  priority?: TaskPriority;
  relatedType?: RelatedType | null;
  relatedId?: string | null;
}
export type ActivityInput = Omit<
  CreateActivityDto,
  'relatedType' | 'relatedId'
> &
  TaskFields;
export type ActivityChanges = UpdateActivityDto & TaskFields;

@Injectable()
export class ActivitiesService {
  constructor(
    @InjectRepository(Activity) private readonly repo: Repository<Activity>,
    private readonly auth: AuthenticationContext,
    private readonly history: HistoryService,
  ) {}

  /** Actividades de un registro: primero las tareas pendientes, luego lo más reciente. */
  async findFor(relatedType: RelatedType, relatedId: string) {
    const me = this.auth.requireUser();
    assertPermission(me, relatedType, 'view');
    return this.baseQuery()
      .where('a.organizationId = :org', { org: me.organizationId })
      .andWhere('a.relatedType = :relatedType AND a.relatedId = :relatedId', {
        relatedType,
        relatedId,
      })
      .orderBy(
        `CASE WHEN a.type = 'task' AND a.completedAt IS NULL THEN 0 ELSE 1 END`,
        'ASC',
      )
      .addOrderBy('COALESCE(a.dueAt, a.createdAt)', 'DESC')
      .getMany();
  }

  /** Mis tareas pendientes y próximas reuniones (para el inicio). */
  async findMine() {
    const me = this.auth.requireUser();
    const items = await this.baseQuery()
      .where('a.organizationId = :org AND a.assignedToId = :me', {
        org: me.organizationId,
        me: me.id,
      })
      .andWhere(
        `((a.type = 'task' AND a.completedAt IS NULL) OR (a.type = 'meeting' AND a.dueAt >= now() - interval '1 day'))`,
      )
      .orderBy('a.dueAt', 'ASC', 'NULLS LAST')
      .take(20)
      .getMany();
    const names = await findRelatedNames(this.repo.manager, items);
    return items.map((a) => ({
      ...a,
      relatedName: names.get(a.relatedId ?? '') ?? null,
    }));
  }

  async create(dto: ActivityInput) {
    const me = this.auth.requireUser();
    await this.assertRelated(dto);
    await assertActiveUser(
      this.repo.manager,
      dto.assignedToId,
      me.organizationId,
    );
    const { completed, ...data } = dto;
    // Llamadas y notas son registros de algo que ya pasó: quedan completadas.
    const done = dto.status
      ? dto.status === 'completed'
      : (completed ?? (dto.type === 'call' || dto.type === 'note'));
    const activity = await this.repo.save(
      this.repo.create({
        ...data,
        organizationId: me.organizationId,
        assignedToId:
          dto.assignedToId !== undefined
            ? dto.assignedToId
            : me.type === 'standard'
              ? me.id
              : null,
        status: dto.status ?? (done ? 'completed' : 'pending'),
        completedAt: done ? new Date() : null,
        createdById: me.id,
        updatedById: me.id,
      }),
    );
    if (activity.type === 'task')
      await this.history.recordCreated(TASKS, activity);
    return this.findOne(activity.id);
  }

  async update(id: string, dto: ActivityChanges) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    // Quien tiene la tarea asignada siempre puede trabajarla.
    if (before.assignedToId !== me.id)
      assertPermission(me, before.relatedType ?? TASKS, 'edit');
    if (dto.relatedType !== undefined || dto.relatedId !== undefined)
      await this.assertRelated(dto, before);
    await assertActiveUser(
      this.repo.manager,
      dto.assignedToId,
      me.organizationId,
    );

    const { completed, ...changes } = dto;
    const status = dto.status ?? this.statusFrom(completed, before.status);
    await this.repo.update(
      { id, organizationId: me.organizationId },
      {
        ...changes,
        status,
        completedAt:
          status === 'completed' ? (before.completedAt ?? new Date()) : null,
        updatedById: me.id,
      },
    );
    if (before.type === 'task')
      await this.recordTaskChanges(before, { ...changes, status });
    return this.findOne(id);
  }

  async remove(id: string) {
    const me = this.auth.requireUser();
    const { relatedType } = await this.findOne(id);
    if (relatedType) assertPermission(me, relatedType, 'edit');
    else assertPermission(me, TASKS, 'delete');
    await this.repo.delete({ id, organizationId: me.organizationId });
  }

  /** Mueve las actividades de un registro a otro (al convertir un candidato). */
  moveAll(
    manager: EntityManager,
    from: { type: RelatedType; id: string },
    to: { type: RelatedType; id: string },
  ) {
    return manager.update(
      Activity,
      { relatedType: from.type, relatedId: from.id },
      { relatedType: to.type, relatedId: to.id },
    );
  }

  /** Borra las actividades de un registro que se elimina. */
  removeFor(manager: EntityManager, type: RelatedType, id: string) {
    return manager.delete(Activity, { relatedType: type, relatedId: id });
  }

  // ---------- Internos ----------

  /** El registro relacionado debe existir y poderse editar. Sin registro, es una tarea general. */
  private async assertRelated(dto: TaskFields, before?: Activity) {
    const me = this.auth.requireUser();
    const { relatedType, relatedId } = dto;
    if (!relatedType !== !relatedId)
      throw new BadRequestException('Envía relatedType y relatedId juntos');
    if (
      before &&
      relatedId === before.relatedId &&
      relatedType === before.relatedType
    )
      return;
    assertPermission(me, relatedType ?? TASKS, 'edit');
    if (relatedType && relatedId)
      await assertRelatedExists(
        this.repo.manager,
        relatedType,
        relatedId,
        me.organizationId,
      );
  }

  /** Estado según la casilla de completada (desmarcarla la deja pendiente). */
  private statusFrom(completed: boolean | undefined, current: TaskStatus) {
    if (completed === undefined) return current;
    if (completed) return 'completed';
    return current === 'completed' ? 'pending' : current;
  }

  /** En el historial, el registro relacionado se guarda por su nombre. */
  private async recordTaskChanges(before: Activity, changes: ActivityChanges) {
    const { relatedType, relatedId, ...rest } = changes;
    const fields: Record<string, unknown> = { ...rest };
    const old: Record<string, unknown> & Activity = { ...before };
    if (relatedId !== undefined && relatedId !== before.relatedId) {
      const names = await findRelatedNames(this.repo.manager, [
        before,
        { relatedType: relatedType ?? null, relatedId },
      ]);
      old.related = names.get(before.relatedId ?? '') ?? null;
      fields.related = names.get(relatedId ?? '') ?? null;
    }
    await this.history.recordChanges(TASKS, old, fields);
  }

  private async findOne(id: string) {
    const activity = await this.baseQuery()
      .where('a.id = :id AND a.organizationId = :org', {
        id,
        org: this.auth.requireUser().organizationId,
      })
      .getOne();
    if (!activity) throw new NotFoundException('Actividad no encontrada');
    return activity;
  }

  private baseQuery() {
    return this.repo
      .createQueryBuilder('a')
      .leftJoin('a.assignedTo', 'assignedTo')
      .addSelect(['assignedTo.id', 'assignedTo.name'])
      .leftJoin('a.createdBy', 'createdBy')
      .addSelect(['createdBy.id', 'createdBy.name']);
  }
}
