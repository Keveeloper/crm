import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { TaxIdType } from '../common/tax-id.js';

/** Empresa que usa el CRM (tenant). Debugploy es la primera. Sus datos salen en las cotizaciones. */
@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 150 })
  name: string;

  /** Tipo de documento, tal como se imprime (NIT, C.C., RUC…). */
  @Column({ type: 'varchar', length: 20, default: 'NIT' })
  taxIdType: TaxIdType;

  @Column({ type: 'varchar', length: 30, nullable: true })
  taxId: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 180, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  website: string | null;

  /** Logo pequeño como data URL (PNG o JPEG). No se carga por defecto: usa `findCurrentWithLogo()`. */
  @Column({ type: 'text', nullable: true, select: false })
  logo?: string | null;

  /** Condiciones que se proponen en cada cotización nueva. */
  @Column({ type: 'text', nullable: true })
  quoteTerms: string | null;

  /** Último consecutivo de cotización usado. */
  @Column({ type: 'int', default: 0, select: false })
  lastQuoteNumber?: number;

  /** Último consecutivo de caso usado. */
  @Column({ type: 'int', default: 0, select: false })
  lastCaseNumber?: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
