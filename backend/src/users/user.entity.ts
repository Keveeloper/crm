import { Column, Entity, Index } from 'typeorm';
import { AuditedEntity } from '../common/entities/audited.entity.js';
import type { Permissions, Role } from '../common/permissions/permissions.js';

export type UserType = 'standard' | 'integration';

@Entity('users')
export class User extends AuditedEntity {
  @Column({ length: 120 })
  name: string;

  /** Único en todo el sistema: el login es solo con correo. Siempre en minúsculas. */
  @Index({ unique: true })
  @Column({ length: 180 })
  email: string;

  /** Nunca sale en las consultas normales (`select: false`). Null para usuarios de integración. */
  @Column({ type: 'varchar', nullable: true, select: false })
  passwordHash?: string | null;

  @Column({ type: 'varchar', length: 20 })
  role: Role;

  @Column({ type: 'jsonb', default: {} })
  permissions: Permissions;

  /** `integration`: usuario técnico detrás de una API Key (ej. "Integración SaaS Logístico"). */
  @Column({ type: 'varchar', length: 20, default: 'standard' })
  type: UserType;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  lastLoginAt: Date | null;

  /** Cuándo creó su contraseña. Null: invitación pendiente o contraseña restablecida sin crear la nueva. */
  @Column({ type: 'timestamptz', nullable: true })
  passwordSetAt: Date | null;

  /** Después de la contraseña debe confirmar con una passkey (MFA). Lo activa un administrador. */
  @Column({ default: false })
  passkeyRequired: boolean;

  /** No se guarda: aplicación conectada (ej. "Claude") que actúa por el usuario en esta petición. */
  via?: string;
}
