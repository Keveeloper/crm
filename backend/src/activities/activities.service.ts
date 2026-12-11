import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { EntityManager, Repository } from 'typeorm';
import {
  assertRelatedExists,
  findRelatedNames,
  type RelatedType,
} from '../common/database/related-record.js';
import { assertPermission } from '../common/permissions/assert-permission.js';
import { Activity } from './activity.entity.js';
import { CreateActivityDto, UpdateActivityDto } from './dto/activity.dto.js';

@Injectable()
export class ActivitiesService {
  constructor(
    @InjectRepository(Activity) private readonly repo: Repository<Activity>,
    private readonly auth: AuthenticationContext,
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
      relatedName: names.get(a.relatedId) ?? null,
    }));
  }

  async create(dto: CreateActivityDto) {
    const me = this.auth.requireUser();
    assertPermission(me, dto.relatedType, 'edit');
    await assertRelatedExists(
      this.repo.manager,
      dto.relatedType,
      dto.relatedId,
      me.organizationId,
    );
    const { completed, ...data } = dto;
    // Llamadas y notas son registros de algo que ya pasó: quedan completadas.
    const done = completed ?? (dto.type === 'call' || dto.type === 'note');
    const activity = await this.repo.save(
      this.repo.create({
        ...data,
        organizationId: me.organizationId,
        assignedToId:
          dto.assignedToId ?? (me.type === 'standard' ? me.id : null),
        completedAt: done ? new Date() : null,
        createdById: me.id,
        updatedById: me.id,
      }),
    );
    return this.findOne(activity.id);
  }

  async update(id: string, dto: UpdateActivityDto) {
    const me = this.auth.requireUser();
    const activity = await this.findOne(id);
    assertPermission(me, activity.relatedType, 'edit');
    const { completed, ...data } = dto;
    const changes: Partial<Activity> = { ...data, updatedById: me.id };
    if (completed !== undefined) {
      changes.completedAt = completed
        ? (activity.completedAt ?? new Date())
        : null;
    }
    await this.repo.update({ id, organizationId: me.organizationId }, changes);
    return this.findOne(id);
  }

  async remove(id: string) {
    const me = this.auth.requireUser();
    const activity = await this.findOne(id);
    assertPermission(me, activity.relatedType, 'edit');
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
