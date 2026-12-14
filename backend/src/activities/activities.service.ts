import {
  BadRequestException,
  ForbiddenException,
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
import { hasPermission } from '../common/permissions/permissions.js';
import { HistoryService } from '../history/history.service.js';
import {
  Activity,
  type ActivityType,
  type TaskPriority,
  type TaskStatus,
} from './activity.entity.js';
import { CreateActivityDto, UpdateActivityDto } from './dto/activity.dto.js';

/** Módulo de cada tipo: define su permiso y la clave de su historial. */
const MODULE_BY_TYPE = { task: 'tasks', meeting: 'calendar' } as const;
const moduleOf = (type: ActivityType) =>
  type === 'task' || type === 'meeting' ? MODULE_BY_TYPE[type] : null;

const HOUR = 60 * 60 * 1000;

/** Lo que los módulos de tareas y calendario agregan a una actividad. */
interface ExtraFields {
  status?: TaskStatus;
  priority?: TaskPriority;
  relatedType?: RelatedType | null;
  relatedId?: string | null;
}
export type ActivityInput = Omit<
  CreateActivityDto,
  'relatedType' | 'relatedId'
> &
  ExtraFields;
export type ActivityChanges = UpdateActivityDto & ExtraFields;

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
    await this.assertRelated(dto, dto.type);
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
        ...(dto.type === 'meeting' && this.meetingTimes(dto)),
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
        createdVia: me.via ?? null,
        updatedById: me.id,
      }),
    );
    const module = moduleOf(activity.type);
    if (module) await this.history.recordCreated(module, activity);
    return this.findOne(activity.id);
  }

  async update(id: string, dto: ActivityChanges) {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    this.assertCanEdit(before);
    if (dto.relatedType !== undefined || dto.relatedId !== undefined)
      await this.assertRelated(dto, before.type, before);
    await assertActiveUser(
      this.repo.manager,
      dto.assignedToId,
      me.organizationId,
    );

    const { completed, ...data } = dto;
    const moved = dto.dueAt !== undefined || dto.endAt !== undefined;
    const changes = {
      ...data,
      ...(before.type === 'meeting' && moved && this.meetingTimes(dto, before)),
    };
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
    const module = moduleOf(before.type);
    if (module)
      await this.recordChanges(module, before, { ...changes, status });
    return this.findOne(id);
  }

  async remove(id: string) {
    const me = this.auth.requireUser();
    const activity = await this.findOne(id);
    if (activity.type === 'meeting') this.assertCanEdit(activity);
    else if (activity.relatedType)
      assertPermission(me, activity.relatedType, 'edit');
    else assertPermission(me, 'tasks', 'delete');
    await this.repo.delete({ id, organizationId: me.organizationId });
  }

  /** Quien la tiene asignada siempre puede trabajarla; los demás, según el registro relacionado. */
  canEdit(activity: Activity): boolean {
    const me = this.auth.requireUser();
    if (activity.assignedToId === me.id) return true;
    if (activity.relatedType)
      return hasPermission(me, activity.relatedType, 'edit');
    // Un evento sin registro es personal: aparte de su responsable, solo lo cambia quien lo creó.
    if (activity.type === 'meeting') return activity.createdById === me.id;
    return hasPermission(me, 'tasks', 'edit');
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

  private assertCanEdit(activity: Activity) {
    if (!this.canEdit(activity))
      throw new ForbiddenException('No tienes permiso para esta acción');
  }

  /**
   * Inicio y fin de un evento. Sin fin dura una hora; si solo se mueve el inicio,
   * conserva su duración.
   */
  private meetingTimes(dto: ActivityChanges, before?: Activity) {
    const start = dto.dueAt !== undefined ? dto.dueAt : before?.dueAt;
    if (!start) return { dueAt: null, endAt: null };
    const duration =
      before?.dueAt && before.endAt
        ? before.endAt.getTime() - before.dueAt.getTime()
        : HOUR;
    const endAt =
      dto.endAt ??
      new Date(start.getTime() + (dto.endAt === null ? HOUR : duration));
    if (endAt <= start)
      throw new BadRequestException(
        'El evento debe terminar después de empezar',
      );
    return { dueAt: start, endAt };
  }

  /** El registro relacionado debe existir y poderse editar. Las tareas y eventos pueden no tenerlo. */
  private async assertRelated(
    dto: ExtraFields,
    type: ActivityType,
    before?: Activity,
  ) {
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
    const module = relatedType ?? moduleOf(type);
    if (module) assertPermission(me, module, 'edit');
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
  private async recordChanges(
    module: string,
    before: Activity,
    changes: ActivityChanges,
  ) {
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
    await this.history.recordChanges(module, old, fields);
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
