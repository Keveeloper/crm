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

/**
 * Actividad ligada a un candidato, cuenta o contacto:
 * - task: tarea con fecha límite que se marca como completada
 * - call: llamada registrada
 * - meeting: reunión / demo con fecha de inicio y fin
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

  /** Cuándo se completó la tarea (null = pendiente). */
  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @Column({ type: 'varchar', length: 20 })
  relatedType: RelatedType;

  @Column({ type: 'uuid' })
  relatedId: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  assignedToId: string | null;

  @ManyToOne('User', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_to_id' })
  assignedTo?: Relation<User> | null;
}
