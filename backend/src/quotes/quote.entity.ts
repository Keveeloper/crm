import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  type Relation,
} from 'typeorm';
import { numericTransformer } from '../common/database/numeric.transformer.js';
import { AuditedEntity } from '../common/entities/audited.entity.js';
import type { Opportunity } from '../opportunities/opportunity.entity.js';
import type { PriceBook } from '../pricebooks/price-book.entity.js';
import type { Proposal } from '../products/proposal.js';
import type { QuoteItem } from './quote-item.entity.js';

export const QUOTE_STATUSES = [
  'draft',
  'sent',
  'accepted',
  'rejected',
] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

/** Propuesta del producto principal, con la posición de su línea. */
export type QuoteProposal = Proposal & { position: number };

/** A qué estados se puede pasar desde cada uno. Volver a borrador permite corregirla. */
export const QUOTE_TRANSITIONS: Record<QuoteStatus, QuoteStatus[]> = {
  draft: ['sent', 'accepted'],
  sent: ['draft', 'accepted', 'rejected'],
  accepted: ['draft', 'sent'],
  rejected: ['draft', 'sent'],
};

const money = {
  type: 'numeric',
  precision: 14,
  scale: 2,
  default: 0,
  transformer: numericTransformer,
} as const;

/** Cotización de una oportunidad. Solo se puede editar en borrador. */
@Entity('quotes')
@Index(['organizationId', 'number'], { unique: true })
// Una sola cotización aceptada por oportunidad.
@Index(['opportunityId'], { unique: true, where: `"status" = 'accepted'` })
export class Quote extends AuditedEntity {
  /** Consecutivo por organización: COT-0001. */
  @Column({ length: 20 })
  number: string;

  @Index()
  @Column({ type: 'uuid' })
  opportunityId: string;

  /** No se puede borrar una oportunidad que tiene cotizaciones. */
  @ManyToOne('Opportunity', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'opportunity_id' })
  opportunity?: Relation<Opportunity>;

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status: QuoteStatus;

  /** Lista con la que se calculan los precios; vacía: precio base de cada producto. */
  @Column({ type: 'uuid', nullable: true })
  priceBookId: string | null;

  @ManyToOne('PriceBook', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'price_book_id' })
  priceBook?: Relation<PriceBook> | null;

  @Column({ type: 'date', nullable: true })
  validUntil: string | null;

  /** Notas y condiciones que salen en el PDF. */
  @Column({ type: 'text', nullable: true })
  notes: string | null;

  /**
   * Copia de la propuesta comercial, tomada al salir de borrador: si después
   * cambia el producto, el PDF que ya se envió sigue igual.
   */
  @Column({ type: 'jsonb', nullable: true, select: false })
  proposal?: QuoteProposal | null;

  @Column(money)
  subtotal: number;

  @Column(money)
  discount: number;

  @Column(money)
  tax: number;

  @Column(money)
  total: number;

  @OneToMany('QuoteItem', 'quote')
  items?: Relation<QuoteItem>[];
}
