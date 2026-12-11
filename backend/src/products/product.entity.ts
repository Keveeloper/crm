import { Column, Entity, Index } from 'typeorm';
import { numericTransformer } from '../common/database/numeric.transformer.js';
import type { Proposal } from './proposal.js';
import { AuditedEntity } from '../common/entities/audited.entity.js';

export const PRODUCT_FAMILIES = ['software', 'services', 'support'] as const;
export type ProductFamily = (typeof PRODUCT_FAMILIES)[number];

export const BILLING_PERIODS = ['one_time', 'monthly', 'yearly'] as const;
export type BillingPeriod = (typeof BILLING_PERIODS)[number];

/** Producto o servicio que se vende (ej. un plan del SaaS). */
@Entity('products')
@Index(['organizationId', 'code'], {
  unique: true,
  where: '"code" IS NOT NULL',
})
@Index(['organizationId', 'externalId'], {
  unique: true,
  where: '"external_id" IS NOT NULL',
})
export class Product extends AuditedEntity {
  @Column({ length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  code: string | null;

  @Column({ type: 'varchar', length: 20, default: 'software' })
  family: ProductFamily;

  /** Precio de lista, sin IVA. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
    transformer: numericTransformer,
  })
  price: number;

  /** IVA en porcentaje (0 si está excluido o exento). */
  @Column({
    type: 'numeric',
    precision: 5,
    scale: 2,
    default: 19,
    transformer: numericTransformer,
  })
  taxRate: number;

  @Column({ type: 'varchar', length: 20, default: 'one_time' })
  billingPeriod: BillingPeriod;

  /** Los inactivos no se ofrecen en cotizaciones nuevas. */
  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Contenido comercial para el PDF de la cotización. Solo se carga en el detalle. */
  @Column({ type: 'jsonb', nullable: true, select: false })
  proposal?: Proposal | null;

  /** Id del plan o producto en el sistema externo. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  externalId: string | null;
}
