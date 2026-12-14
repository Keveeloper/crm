import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Aplicación que se registró para pedir acceso (ej. Claude). No tiene acceso a nada por sí sola. */
@Entity('oauth_clients')
export class OAuthClient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'text', array: true })
  redirectUris: string[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
