import {
  Column,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { numericTransformer } from '../common/database/numeric.transformer.js';
import type { BillingPeriod, Product } from './product.entity.js';

const percent = {
  type: 'numeric',
  precision: 5,
  scale: 2,
  default: 0,
  transformer: numericTransformer,
} as const;

/**
 * Línea de una cotización o de una oportunidad. Guarda una copia del producto
 * (nombre, precio, IVA): si después cambia el producto, la línea no cambia.
 */
export abstract class LineItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', nullable: true })
  productId: string | null;

  @ManyToOne('Product', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'product_id' })
  product?: Relation<Product> | null;

  /** Orden dentro de la lista. */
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
  @Column(percent)
  discountRate: number;

  /** IVA de la línea (%). */
  @Column(percent)
  taxRate: number;
}
