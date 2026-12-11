import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { numericTransformer } from '../common/database/numeric.transformer.js';
import type { BillingPeriod, Product } from '../products/product.entity.js';
import type { Quote } from './quote.entity.js';

/**
 * Línea de una cotización. Guarda una copia del producto (nombre, precio, IVA):
 * si después cambia el producto, la cotización no cambia.
 */
@Entity('quote_items')
export class QuoteItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  quoteId: string;

  @ManyToOne('Quote', 'items', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quote_id' })
  quote?: Relation<Quote>;

  @Column({ type: 'uuid', nullable: true })
  productId: string | null;

  @ManyToOne('Product', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'product_id' })
  product?: Relation<Product> | null;

  /** Orden dentro de la cotización. */
  @Column({ type: 'int' })
  position: number;

  @Column({ length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({
    type: 'numeric',
    precision: 10,
    scale: 2,
    transformer: numericTransformer,
  })
  quantity: number;

  /** Precio unitario sin IVA. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    transformer: numericTransformer,
  })
  unitPrice: number;

  @Column({ type: 'varchar', length: 20, default: 'one_time' })
  billingPeriod: BillingPeriod;

  /** Condición que sale en el PDF; vacía: según el cobro (ej. "Mensual"). */
  @Column({ type: 'varchar', length: 100, nullable: true })
  condition: string | null;

  /** Descuento de la línea (%). */
  @Column({
    type: 'numeric',
    precision: 5,
    scale: 2,
    default: 0,
    transformer: numericTransformer,
  })
  discountRate: number;

  /** IVA de la línea (%). */
  @Column({
    type: 'numeric',
    precision: 5,
    scale: 2,
    default: 0,
    transformer: numericTransformer,
  })
  taxRate: number;
}
