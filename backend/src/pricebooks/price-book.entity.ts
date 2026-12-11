import { Column, Entity, Index, OneToMany, type Relation } from 'typeorm';
import { AuditedEntity } from '../common/entities/audited.entity.js';
import type { PriceBookEntry } from './price-book-entry.entity.js';

/**
 * Lista de precios especiales (ej. "Clientes fundadores"). Se asigna a una cuenta o a una
 * cotización; los productos que no están en ella se cotizan a su precio base.
 */
@Entity('price_books')
@Index(['organizationId', 'name'], { unique: true })
export class PriceBook extends AuditedEntity {
  @Column({ length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Las inactivas no se aplican a cotizaciones nuevas. */
  @Column({ default: true })
  isActive: boolean;

  @OneToMany('PriceBookEntry', 'priceBook')
  entries?: Relation<PriceBookEntry>[];

  /** Cuántos productos tienen precio especial (solo en el listado). */
  productCount?: number;
}
