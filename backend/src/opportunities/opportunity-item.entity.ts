import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { LineItem } from '../products/line-item.js';
import type { Opportunity } from './opportunity.entity.js';

/** Producto que se vende en una oportunidad: copia de los de su cotización sincronizada. */
@Entity('opportunity_items')
export class OpportunityItem extends LineItem {
  @Index()
  @Column({ type: 'uuid' })
  opportunityId: string;

  @ManyToOne('Opportunity', 'items', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'opportunity_id' })
  opportunity?: Relation<Opportunity>;
}
