import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import { AuditedEntity } from '../common/entities/audited.entity.js';
import type { Account } from '../accounts/account.entity.js';
import type { Contact } from '../contacts/contact.entity.js';
import type { User } from '../users/user.entity.js';

export const LEAD_STATUSES = [
  'new', // Nuevo
  'contacted', // Contactado
  'following_up', // En seguimiento
  'unqualified', // No calificado
  'converted', // Convertido (solo se llega convirtiendo)
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_SOURCES = [
  'web',
  'referral',
  'event',
  'call',
  'saas',
  'other',
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

/** Candidato (prospecto). Llega a mano o desde el SaaS logístico por API. */
@Entity('leads')
@Index(['organizationId', 'externalId'], {
  unique: true,
  where: '"external_id" IS NOT NULL',
})
export class Lead extends AuditedEntity {
  /** Nombre de la persona de contacto. */
  @Column({ length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  company: string | null;

  /** Cargo. */
  @Column({ type: 'varchar', length: 100, nullable: true })
  title: string | null;

  @Index()
  @Column({ type: 'varchar', length: 180, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 40, nullable: true })
  phone: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  website: string | null;

  /** NIT de la empresa (sirve para detectar duplicados). */
  @Index()
  @Column({ type: 'varchar', length: 30, nullable: true })
  taxId: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  @Column({ type: 'varchar', length: 20, default: 'new' })
  status: LeadStatus;

  @Column({ type: 'varchar', length: 20, default: 'other' })
  source: LeadSource;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  /** Carpeta de Google Drive con la documentación. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  driveFolderUrl: string | null;

  @Column({ type: 'uuid', nullable: true })
  ownerId: string | null;

  @ManyToOne('User', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'owner_id' })
  owner?: Relation<User> | null;

  /** Id del registro en el sistema externo (ej. id del prospecto en el SaaS). */
  @Column({ type: 'varchar', length: 100, nullable: true })
  externalId: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  convertedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  convertedAccountId: string | null;

  @ManyToOne('Account', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'converted_account_id' })
  convertedAccount?: Relation<Account> | null;

  @Column({ type: 'uuid', nullable: true })
  convertedContactId: string | null;

  @ManyToOne('Contact', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'converted_contact_id' })
  convertedContact?: Relation<Contact> | null;
}
