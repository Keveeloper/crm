import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  type Relation,
} from 'typeorm';
import type { Account } from '../accounts/account.entity.js';
import { AuditedEntity } from '../common/entities/audited.entity.js';
import type { Contact } from '../contacts/contact.entity.js';
import type { User } from '../users/user.entity.js';

export const CASE_STATUSES = [
  'new',
  'in_progress',
  'waiting',
  'closed',
] as const;
export type CaseStatus = (typeof CASE_STATUSES)[number];

/** De menor a mayor. */
export const CASE_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type CasePriority = (typeof CASE_PRIORITIES)[number];

export const CASE_TYPES = [
  'question',
  'problem',
  'request',
  'billing',
] as const;
export type CaseType = (typeof CASE_TYPES)[number];

export const CASE_ORIGINS = [
  'phone',
  'whatsapp',
  'email',
  'web',
  'saas',
] as const;
export type CaseOrigin = (typeof CASE_ORIGINS)[number];

/** Caso de servicio al cliente: una pregunta, falla o solicitud que hay que resolver. */
@Entity('cases')
@Index(['organizationId', 'number'], { unique: true })
@Index(['organizationId', 'status'])
@Index(['organizationId', 'externalId'], {
  unique: true,
  where: '"external_id" IS NOT NULL',
})
export class SupportCase extends AuditedEntity {
  /** Consecutivo por organización: CAS-0001. */
  @Column({ length: 20 })
  number: string;

  @Column({ length: 200 })
  subject: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 20, default: 'new' })
  status: CaseStatus;

  @Column({ type: 'varchar', length: 20, default: 'medium' })
  priority: CasePriority;

  @Column({ type: 'varchar', length: 20, default: 'question' })
  type: CaseType;

  @Column({ type: 'varchar', length: 20, default: 'phone' })
  origin: CaseOrigin;

  /** Vacía si quien escribe todavía no es cliente. */
  @Index()
  @Column({ type: 'uuid', nullable: true })
  accountId: string | null;

  /** No se puede borrar una cuenta que tiene casos. */
  @ManyToOne('Account', { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account?: Relation<Account> | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  contactId: string | null;

  @ManyToOne('Contact', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'contact_id' })
  contact?: Relation<Contact> | null;

  /** Responsable de resolverlo. */
  @Column({ type: 'uuid', nullable: true })
  ownerId: string | null;

  @ManyToOne('User', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'owner_id' })
  owner?: Relation<User> | null;

  /** Cómo se resolvió. */
  @Column({ type: 'text', nullable: true })
  resolution: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  closedAt: Date | null;

  /** Id en el sistema externo (ej. el ticket del SaaS). */
  @Column({ type: 'varchar', length: 100, nullable: true })
  externalId: string | null;
}
