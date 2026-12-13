import { Column, Entity, Index } from 'typeorm';
import { AuditedEntity } from '../common/entities/audited.entity.js';

/** Datos de la empresa que se pueden mostrar en el encabezado. */
export const COMPANY_FIELDS = [
  'name',
  'taxId',
  'address',
  'city',
  'phone',
  'email',
  'website',
] as const;
export type CompanyField = (typeof COMPANY_FIELDS)[number];

/** Datos del cliente; su nombre siempre sale. */
export const CLIENT_FIELDS = [
  'taxId',
  'address',
  'city',
  'phone',
  'contact',
  'email',
] as const;
export type ClientField = (typeof CLIENT_FIELDS)[number];

/** Datos de la cotización; su número siempre sale. */
export const QUOTE_FIELDS = [
  'date',
  'validUntil',
  'opportunity',
  'preparedBy',
] as const;
export type QuoteField = (typeof QUOTE_FIELDS)[number];

/** Columnas de los productos; el nombre y el valor siempre salen. */
export const ITEM_COLUMNS = [
  'description',
  'quantity',
  'unitPrice',
  'billing',
  'discount',
  'tax',
] as const;
export type ItemColumn = (typeof ITEM_COLUMNS)[number];

/** Plantilla con la que se descarga el PDF de una cotización. */
@Entity('quote_templates')
// Una sola predeterminada por organización.
@Index(['organizationId'], { unique: true, where: '"is_default"' })
export class QuoteTemplate extends AuditedEntity {
  @Column({ length: 100 })
  name: string;

  /** La que se usa si no se elige otra. */
  @Column({ default: false })
  isDefault: boolean;

  /** Título del documento. */
  @Column({ length: 60 })
  title: string;

  /** Color del título, la tabla y el total. */
  @Column({ length: 7 })
  color: string;

  /** Logo propio de la plantilla (data URL); vacío: el de la empresa. */
  @Column({ type: 'text', nullable: true, select: false })
  logo?: string | null;

  @Column({ type: 'text', array: true })
  companyFields: CompanyField[];

  @Column({ type: 'text', array: true })
  clientFields: ClientField[];

  @Column({ type: 'text', array: true })
  quoteFields: QuoteField[];

  @Column({ type: 'text', array: true })
  itemColumns: ItemColumn[];

  /** Imprime las notas y condiciones de la cotización, si tiene. */
  @Column()
  showNotes: boolean;

  /** Imagen de la firma del representante legal (data URL). */
  @Column({ type: 'text', nullable: true, select: false })
  signature?: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  signerName: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  signerRole: string | null;

  /** Deja el espacio para que firme el cliente. */
  @Column()
  clientSignature: boolean;
}

/** Lo que define cómo se ve el PDF. */
export type QuoteDesign = Omit<
  QuoteTemplate,
  keyof AuditedEntity | 'name' | 'isDefault'
>;

/** Diseño de partida, y el que se usa mientras la empresa no tenga plantillas. */
export const DEFAULT_DESIGN: QuoteDesign = {
  title: 'Cotización',
  color: '#1F5C99',
  logo: null,
  companyFields: [...COMPANY_FIELDS],
  clientFields: [...CLIENT_FIELDS],
  quoteFields: ['date', 'validUntil'],
  itemColumns: [...ITEM_COLUMNS],
  showNotes: true,
  signature: null,
  signerName: null,
  signerRole: null,
  clientSignature: true,
};
