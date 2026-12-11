import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/**
 * API Key de una integración. Solo se guarda el hash; la llave completa se muestra una vez.
 * Cada llave actúa como su usuario de integración, así el historial muestra quién hizo cada cambio.
 */
@Entity('api_keys')
export class ApiKey {
  /** Parte pública de la llave (`crm_<id>_<secreto>`). */
  @PrimaryColumn({ length: 64 })
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  organizationId: string;

  @Column({ length: 120 })
  name: string;

  @Column({ length: 100, select: false })
  hash: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'uuid', nullable: true })
  createdById: string | null;
}
