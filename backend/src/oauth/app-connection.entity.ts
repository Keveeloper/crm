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
import { OAuthClient } from './oauth-client.entity.js';

/**
 * Permiso que un usuario le dio a una aplicación para consultar el CRM en su nombre.
 * De los códigos y tokens solo se guarda el hash. Borrar la fila corta el acceso de inmediato.
 */
@Entity('app_connections')
export class AppConnection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  @Column({ type: 'uuid' })
  clientId: string;

  @ManyToOne(() => OAuthClient, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'client_id' })
  client?: Relation<OAuthClient>;

  @Column({ type: 'text' })
  redirectUri: string;

  @Column({ length: 64 })
  codeChallenge: string;

  /** El usuario también autorizó crear y editar, no solo consultar. */
  @Column({ default: false })
  canWrite: boolean;

  /** Null cuando ya se canjeó: el código sirve una sola vez. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  codeHash: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  accessHash: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  accessExpiresAt: Date | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  refreshHash: string | null;

  /** Hasta cuándo sirve el código y, una vez canjeado, hasta cuándo se puede renovar. */
  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
