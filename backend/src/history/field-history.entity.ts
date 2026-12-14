import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/**
 * Historial de cambios por campo (lista relacionada "Historial" de cada registro).
 * `entityType` usa la misma clave que el módulo de permisos (ej. 'users', 'leads').
 */
@Entity('field_history')
@Index(['entityType', 'recordId'])
export class FieldHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  organizationId: string;

  @Column({ length: 40 })
  entityType: string;

  @Column({ type: 'uuid' })
  recordId: string;

  /** Nombre del campo, o 'created' cuando se creó el registro. */
  @Column({ length: 60 })
  field: string;

  @Column({ type: 'text', nullable: true })
  oldValue: string | null;

  @Column({ type: 'text', nullable: true })
  newValue: string | null;

  @Column({ type: 'uuid', nullable: true })
  changedById: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'changed_by_id' })
  changedBy?: Relation<User> | null;

  /** Aplicación conectada que hizo el cambio por el usuario (ej. "Claude"). Null: el propio usuario. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  via: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  changedAt: Date;
}
