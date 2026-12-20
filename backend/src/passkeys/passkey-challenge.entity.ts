import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Para qué sirve el reto:
 * - `add`: el usuario, con sesión, agrega otra passkey (otro dispositivo).
 * - `enroll`: ya puso bien la contraseña y debe crear su primera passkey para entrar.
 * - `login`: ya puso bien la contraseña y debe confirmar con una de sus passkeys.
 */
export type ChallengePurpose = 'add' | 'enroll' | 'login';

/** Reto de un solo uso. Vence en pocos minutos. */
@Entity('passkey_challenges')
export class PasskeyChallenge {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 128 })
  challenge: string;

  @Column({ type: 'varchar', length: 10 })
  purpose: ChallengePurpose;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;
}
