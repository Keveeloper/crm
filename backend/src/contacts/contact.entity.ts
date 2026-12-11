import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from '../common/entities/audited.entity.js';
import type { Account } from '../accounts/account.entity.js';

/** Contacto: una persona de una cuenta. */
@Entity('contacts')
@Index(['organizationId', 'externalId'], {
  unique: true,
  where: '"external_id" IS NOT NULL',
})
export class Contact extends AuditedEntity {
  @Index()
  @Column({ type: 'uuid' })
  accountId: string;

  /** No se puede borrar una cuenta que todavía tiene contactos. */
  @ManyToOne('Account', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account?: Relation<Account>;

  @Column({ length: 150 })
  name: string;

  /** Cargo. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  title: string | null;

  @Index()
  @Column({ type: 'varchar', length: 180, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  phone: string | null;

  /** Contacto principal de la cuenta. */
  @Column({ default: false })
  isPrimary: boolean;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  externalId: string | null;
}
