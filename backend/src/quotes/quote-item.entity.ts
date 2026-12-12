import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { LineItem } from '../products/line-item.js';
import type { Quote } from './quote.entity.js';

/** Producto de una cotización. */
@Entity('quote_items')
export class QuoteItem extends LineItem {
  @Index()
  @Column({ type: 'uuid' })
  quoteId: string;

  @ManyToOne('Quote', 'items', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quote_id' })
  quote?: Relation<Quote>;
}
