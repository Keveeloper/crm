import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  type Relation,
} from 'typeorm';
import type { Account } from '../accounts/account.entity.js';
import { numericTransformer } from '../common/database/numeric.transformer.js';
import { AuditedEntity } from '../common/entities/audited.entity.js';
import type { Contact } from '../contacts/contact.entity.js';
import type { Quote } from '../quotes/quote.entity.js';
import type { User } from '../users/user.entity.js';
import type { OpportunityItem } from './opportunity-item.entity.js';

/** Etapas en orden, con la probabilidad que se asigna al entrar a cada una. */
export const STAGE_PROBABILITY = {
  qualify: 10,
  present: 25,
  propose: 50,
  negotiate: 75,
  won: 100,
  lost: 0,
} as const;
export type OpportunityStage = keyof typeof STAGE_PROBABILITY;
export const OPPORTUNITY_STAGES = Object.keys(
  STAGE_PROBABILITY,
) as OpportunityStage[];

export const isClosedStage = (stage: OpportunityStage) =>
  stage === 'won' || stage === 'lost';

export const OPPORTUNITY_TYPES = ['new_business', 'renewal'] as const;
export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number];

/** Oportunidad de venta de una cuenta. */
@Entity('opportunities')
@Index(['organizationId', 'stage'])
@Index(['organizationId', 'externalId'], {
  unique: true,
  where: '"external_id" IS NOT NULL',
})
export class Opportunity extends AuditedEntity {
  @Column({ length: 150 })
  name: string;

  @Index()
  @Column({ type: 'uuid' })
  accountId: string;

  /** No se puede borrar una cuenta que tiene oportunidades. */
  @ManyToOne('Account', { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'account_id' })
  account?: Relation<Account>;

  /** Contacto principal de la negociación. */
  @Column({ type: 'uuid', nullable: true })
  contactId: string | null;

  @ManyToOne('Contact', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'contact_id' })
  contact?: Relation<Contact> | null;

  @Column({ type: 'varchar', length: 20, default: 'new_business' })
  type: OpportunityType;

  @Column({ type: 'varchar', length: 20, default: 'qualify' })
  stage: OpportunityStage;

  /** Probabilidad de cierre (%). */
  @Column({ type: 'int', default: STAGE_PROBABILITY.qualify })
  probability: number;

  /** Valor de la venta, sin IVA. Con una cotización sincronizada, es el de ella. */
  @Column({
    type: 'numeric',
    precision: 14,
    scale: 2,
    default: 0,
    transformer: numericTransformer,
  })
  amount: number;

  /** La única cotización que define los productos y el valor de la oportunidad. */
  @Column({ type: 'uuid', nullable: true })
  syncedQuoteId: string | null;

  @ManyToOne('Quote', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'synced_quote_id' })
  syncedQuote?: Relation<Quote> | null;

  /** Productos que se venden (solo en el detalle). */
  @OneToMany('OpportunityItem', 'opportunity')
  items?: Relation<OpportunityItem>[];

  /** Fecha estimada de cierre. */
  @Column({ type: 'date', nullable: true })
  closeDate: string | null;

  /** Cuándo pasó a Ganada o Perdida. */
  @Column({ type: 'timestamptz', nullable: true })
  closedAt: Date | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  lostReason: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'uuid', nullable: true })
  ownerId: string | null;

  @ManyToOne('User', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'owner_id' })
  owner?: Relation<User> | null;

  /** Id en el sistema externo (ej. id del pago en el SaaS). */
  @Column({ type: 'varchar', length: 100, nullable: true })
  externalId: string | null;
}
