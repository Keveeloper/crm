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
 * Passkey de un usuario para entrar sin contraseña (WebAuthn).
 * Solo se guarda la llave pública: la privada nunca sale del dispositivo del usuario.
 */
@Entity('passkeys')
export class Passkey {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  organizationId: string;

  @Index()
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  /** Nombre que le pone el usuario, ej. "iPhone de Ana". */
  @Column({ length: 80 })
  name: string;

  /** Id que entrega el dispositivo (base64url). */
  @Index({ unique: true })
  @Column({ length: 1024, select: false })
  credentialId: string;

  /** Llave pública (base64url). No es secreta, pero no hace falta mostrarla. */
  @Column({ type: 'text', select: false })
  publicKey: string;

  /** Contador de firmas del dispositivo: si retrocede, la passkey pudo ser clonada. */
  @Column({
    type: 'bigint',
    default: 0,
    select: false,
    transformer: { to: (v: number) => v, from: (v: string) => Number(v) },
  })
  counter: number;

  @Column({ type: 'jsonb', default: [], select: false })
  transports: string[];

  /** Si se sincroniza entre dispositivos (llavero de Google o de Apple). */
  @Column({ default: false })
  backedUp: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
