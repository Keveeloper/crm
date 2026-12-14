import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from '../common/entities/audited.entity.js';
import type { RelatedType } from '../common/database/related-record.js';
import type { User } from '../users/user.entity.js';

export const ACTIVITY_TYPES = ['task', 'call', 'meeting', 'note'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const TASK_STATUSES = ['pending', 'in_progress', 'completed'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/**
 * Actividad ligada a un registro (candidato, cuenta, caso…):
 * - task: tarea con fecha límite, estado y prioridad; puede no tener registro relacionado
 * - call: llamada registrada
 * - meeting: evento del calendario (reunión, demo) con inicio y fin; tampoco exige registro
 * - note: nota libre
 */
@Entity('activities')
@Index(['relatedType', 'relatedId'])
export class Activity extends AuditedEntity {
  @Column({ type: 'varchar', length: 20 })
  type: ActivityType;

  @Column({ length: 200 })
  subject: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Fecha límite (tarea) o inicio (reunión / llamada). */
  @Column({ type: 'timestamptz', nullable: true })
  dueAt: Date | null;

  /** Fin de la reunión. */
  @Column({ type: 'timestamptz', nullable: true })
  endAt: Date | null;

  /** Lugar o enlace de la reunión. */
  @Column({ type: 'varchar', length: 255, nullable: true })
  location: string | null;

  /** Cuándo se completó. Siempre va de la mano con `status`. */
  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: TaskStatus;

  @Column({ type: 'varchar', length: 20, default: 'medium' })
  priority: TaskPriority;

  @Column({ type: 'varchar', length: 20, nullable: true })
  relatedType: RelatedType | null;

  @Column({ type: 'uuid', nullable: true })
  relatedId: string | null;

  /** Aplicación conectada que la creó por el usuario (ej. "Claude"): las notas y llamadas no tienen historial. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  createdVia: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  assignedToId: string | null;

  @ManyToOne('User', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_to_id' })
  assignedTo?: Relation<User> | null;
}
