import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * - `invite`: usuario nuevo, crea su primera contraseña.
 * - `reset`: un administrador restableció la contraseña y debe crear una nueva.
 */
export type PasswordLinkPurpose = 'invite' | 'reset';

/** Enlace de un solo uso que llega por correo para crear la contraseña. Solo se guarda el hash del token. */
@Entity('password_links')
export class PasswordLink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 10 })
  purpose: PasswordLinkPurpose;

  /** SHA-256 del token. El token solo viaja en el correo. */
  @Index({ unique: true })
  @Column({ length: 64 })
  tokenHash: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
