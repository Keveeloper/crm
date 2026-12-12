import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { Repository } from 'typeorm';
import { ActivitiesService } from '../activities/activities.service.js';
import { Activity } from '../activities/activity.entity.js';
import { withAuditUsers } from '../common/database/query.helpers.js';
import {
  findRelatedNames,
  RELATED_TYPES,
} from '../common/database/related-record.js';
import type { Paginated } from '../common/dto/pagination.dto.js';
import { hasPermission } from '../common/permissions/permissions.js';
import {
  CreateTaskDto,
  ListTasksQueryDto,
  UpdateTaskDto,
} from './dto/task.dto.js';

/** Tarea con el nombre del registro al que está ligada. */
export type TaskView = Activity & { relatedName: string | null };

/**
 * Consulta general de tareas. Guardar y borrar pasa por ActivitiesService,
 * que aplica las mismas reglas que el panel "Actividad" de cada registro.
 */
@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Activity) private readonly repo: Repository<Activity>,
    private readonly auth: AuthenticationContext,
    private readonly activities: ActivitiesService,
  ) {}

  /** Primero las abiertas, por fecha límite; luego las completadas más recientes. */
  async findAll(query: ListTasksQueryDto): Promise<Paginated<TaskView>> {
    const { page, limit, search, status, openOnly, overdue } = query;
    const { priority, assignedToId } = query;
    const qb = this.visibleQuery();
    if (status) qb.andWhere('a.status = :status', { status });
    if (openOnly || overdue) qb.andWhere('a.completedAt IS NULL');
    if (overdue) qb.andWhere('a.dueAt < now()');
    if (priority) qb.andWhere('a.priority = :priority', { priority });
    if (assignedToId === 'none') qb.andWhere('a.assignedToId IS NULL');
    else if (assignedToId)
      qb.andWhere('a.assignedToId = :assignedToId', {
        assignedToId:
          assignedToId === 'me' ? this.auth.requireUser().id : assignedToId,
      });
    if (search)
      qb.andWhere('(a.subject ILIKE :s OR a.description ILIKE :s)', {
        s: `%${search}%`,
      });
    const [tasks, total] = await qb
      .orderBy('a.completedAt', 'DESC', 'NULLS FIRST')
      .addOrderBy('a.dueAt', 'ASC', 'NULLS LAST')
      .addOrderBy('a.createdAt', 'DESC')
      .addOrderBy('a.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data: await this.withRelatedNames(tasks), total, page, limit };
  }

  async findOne(id: string): Promise<TaskView> {
    const task = await withAuditUsers(this.visibleQuery(), 'a')
      .andWhere('a.id = :id', { id })
      .getOne();
    if (!task) throw new NotFoundException('Tarea no encontrada');
    return (await this.withRelatedNames([task]))[0];
  }

  create(dto: CreateTaskDto) {
    return this.activities.create({ ...dto, type: 'task' });
  }

  async update(id: string, dto: UpdateTaskDto) {
    await this.findOne(id);
    return this.activities.update(id, dto);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.activities.remove(id);
  }

  // ---------- Internos ----------

  /** Tareas generales, las de registros que el usuario puede ver y las asignadas a él. */
  private visibleQuery() {
    const me = this.auth.requireUser();
    return this.repo
      .createQueryBuilder('a')
      .leftJoin('a.assignedTo', 'assignedTo')
      .addSelect(['assignedTo.id', 'assignedTo.name'])
      .where(`a.organizationId = :org AND a.type = 'task'`, {
        org: me.organizationId,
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

  private async withRelatedNames(tasks: Activity[]): Promise<TaskView[]> {
    const names = await findRelatedNames(this.repo.manager, tasks);
    return tasks.map((task) => ({
      ...task,
      relatedName: names.get(task.relatedId ?? '') ?? null,
    }));
  }
}
