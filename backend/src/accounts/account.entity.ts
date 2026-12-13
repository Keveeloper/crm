import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import type { TaxIdType } from '../common/tax-id.js';
import { AuditedEntity } from '../common/entities/audited.entity.js';
import type { PriceBook } from '../pricebooks/price-book.entity.js';
import type { User } from '../users/user.entity.js';

export const ACCOUNT_TYPES = ['prospect', 'customer', 'partner'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const INDUSTRIES = [
  'transport',
  'technology',
  'food',
  'health',
  'commerce',
  'other',
] as const;
export type Industry = (typeof INDUSTRIES)[number];

/** Cuenta: la empresa cliente (o prospecto ya calificado). */
@Entity('accounts')
@Index(['organizationId', 'externalId'], {
  unique: true,
  where: '"external_id" IS NOT NULL',
})
export class Account extends AuditedEntity {
  @Column({ length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 20, default: 'prospect' })
  type: AccountType;

  @Column({ type: 'varchar', length: 20, nullable: true })
  industry: Industry | null;

  /** Tipo de documento (NIT, C.C., RUC…). */
  @Column({ type: 'varchar', length: 20, default: 'NIT' })
  taxIdType: TaxIdType;

  /** Número del documento. */
  @Index()
  @Column({ type: 'varchar', length: 30, nullable: true })
  taxId: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  website: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 180, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Carpeta de Google Drive con la documentación. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  driveFolderUrl: string | null;

  @Column({ type: 'uuid', nullable: true })
  ownerId: string | null;

  @ManyToOne('User', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'owner_id' })
  owner?: Relation<User> | null;

  /** Precios especiales que se aplican a sus cotizaciones. */
  @Column({ type: 'uuid', nullable: true })
  priceBookId: string | null;

  @ManyToOne('PriceBook', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'price_book_id' })
  priceBook?: Relation<PriceBook> | null;

  /** Id de la empresa en el sistema externo (ej. id del cliente en el SaaS). */
  @Column({ type: 'varchar', length: 100, nullable: true })
  externalId: string | null;
}
