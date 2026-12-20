import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Reto de un solo uso para crear una passkey o entrar con ella. Vence en pocos minutos. */
@Entity('passkey_challenges')
export class PasskeyChallenge {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 128 })
  challenge: string;

  /** Usuario que crea la passkey. Null cuando es para entrar (aún no se sabe quién es). */
  @Column({ type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;
}
