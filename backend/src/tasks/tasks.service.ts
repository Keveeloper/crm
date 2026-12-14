import { Injectable } from '@nestjs/common';
import { ActivityRecordsService } from '../activities/activity-records.service.js';
import type { CreateTaskDto, ListTasksQueryDto } from './dto/task.dto.js';

@Injectable()
export class TasksService extends ActivityRecordsService {
  protected readonly type = 'task';
  protected readonly notFound = 'Tarea no encontrada';

  /** Primero las abiertas, por fecha límite; luego las completadas más recientes. */
  findAll(query: ListTasksQueryDto) {
    const { status, openOnly, overdue, priority, assignedToId } = query;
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
    return this.paginate(
      qb
        .orderBy('a.completedAt', 'DESC', 'NULLS FIRST')
        .addOrderBy('a.dueAt', 'ASC', 'NULLS LAST')
        .addOrderBy('a.createdAt', 'DESC')
        .addOrderBy('a.id', 'ASC'),
      query,
    );
  }

  create(dto: CreateTaskDto) {
    return this.activities.create({ ...dto, type: this.type });
  }
}
