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
import type { Product } from '../products/product.entity.js';
import type { PriceBook } from './price-book.entity.js';

/** Precio de un producto en una lista. */
@Entity('price_book_entries')
@Index(['priceBookId', 'productId'], { unique: true })
export class PriceBookEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  priceBookId: string;

  @ManyToOne('PriceBook', 'entries', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'price_book_id' })
  priceBook?: Relation<PriceBook>;

  @Index()
  @Column({ type: 'uuid' })
  productId: string;

  @ManyToOne('Product', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product?: Relation<Product>;

  /** Precio sin IVA. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    transformer: numericTransformer,
  })
  price: number;
}
