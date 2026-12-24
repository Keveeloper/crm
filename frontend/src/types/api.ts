// Tipos de la API del backend (mantener sincronizados con los DTOs/entidades).

export const APP_MODULES = [
  'dashboard',
  'tasks',
  'calendar',
  'calls',
  'notes',
  'leads',
  'accounts',
  'contacts',
  'opportunities',
  'quotes',
  'products',
  'pricebooks',
  'cases',
  'users',
] as const
export type AppModuleKey = (typeof APP_MODULES)[number]

export const ACTIONS = ['view', 'edit', 'delete'] as const
export type Action = (typeof ACTIONS)[number]

export type Permissions = Partial<Record<AppModuleKey, Record<Action, boolean>>>

export type Role = 'admin' | 'sales' | 'support' | 'readonly' | 'custom' | 'integration'

export interface UserRef {
  id: string
  name: string
}

export interface Audited {
  id: string
  organizationId: string
  createdAt: string
  updatedAt: string
  createdById: string | null
  updatedById: string | null
  createdBy?: UserRef | null
  updatedBy?: UserRef | null
}

export interface User extends Audited {
  name: string
  email: string
  role: Role
  permissions: Permissions
  type: 'standard' | 'integration'
  isActive: boolean
  lastLoginAt: string | null
  /** Cuándo creó su contraseña. Null: falta crearla (invitación o restablecimiento pendiente). */
  passwordSetAt: string | null
  /** Después de la contraseña debe confirmar con una passkey. */
  passkeyRequired: boolean
}

/** Enlace del correo para crear la contraseña. */
export interface PasswordLinkInfo {
  purpose: 'invite' | 'reset'
  name: string
  email: string
  organization: string
}

/** Tipo de documento de una empresa o persona, tal como se imprime. */
export type TaxIdType = 'NIT' | 'C.C.' | 'C.E.' | 'Pasaporte' | 'RUT' | 'RUC' | 'RFC' | 'CUIT' | 'RIF' | 'CNPJ' | 'Tax ID'

export interface Organization {
  id: string
  name: string
  taxIdType: TaxIdType
  taxId: string | null
  address: string | null
  city: string | null
  phone: string | null
  email: string | null
  website: string | null
  quoteTerms: string | null
  updatedAt: string
  /** Solo lo trae GET /organization. */
  logo?: string | null
}

export interface Paginated<T> {
  data: T[]
  total: number
  page: number
  limit: number
}

export interface HistoryEntry {
  id: string
  field: string
  oldValue: string | null
  newValue: string | null
  changedBy: UserRef | null
  /** Aplicación conectada que hizo el cambio por esa persona, ej. "Claude". */
  via: string | null
  changedAt: string
}

export interface ApiKey {
  id: string
  name: string
  userId: string
  user?: User
  expiresAt: string | null
  lastUsedAt: string | null
  revokedAt: string | null
  createdAt: string
}

export interface Passkey {
  id: string
  name: string
  backedUp: boolean
  lastUsedAt: string | null
  createdAt: string
}

/** Lo que devuelve el login cuando falta confirmar con passkey. */
export interface PasskeyStep {
  mfa: 'enroll' | 'passkey'
  challengeId: string
  options: unknown
}

export interface LoginResponse {
  accessToken: string
  expiresIn: number
  user: User
}

// ---------- Fase 2: ventas ----------

export type LeadStatus = 'new' | 'contacted' | 'following_up' | 'unqualified' | 'converted'
export type LeadSource = 'web' | 'referral' | 'event' | 'call' | 'saas' | 'other'

export interface Lead extends Audited {
  name: string
  company: string | null
  title: string | null
  email: string | null
  phone: string | null
  website: string | null
  taxId: string | null
  city: string | null
  status: LeadStatus
  source: LeadSource
  description: string | null
  driveFolderUrl: string | null
  ownerId: string | null
  owner?: UserRef | null
  externalId: string | null
  convertedAt: string | null
  convertedAccount?: UserRef | null
  convertedContact?: UserRef | null
}

export type AccountType = 'prospect' | 'customer' | 'partner'
export type Industry = 'transport' | 'technology' | 'food' | 'health' | 'commerce' | 'other'

export interface Account extends Audited {
  name: string
  type: AccountType
  industry: Industry | null
  taxIdType: TaxIdType
  taxId: string | null
  website: string | null
  phone: string | null
  email: string | null
  address: string | null
  city: string | null
  description: string | null
  driveFolderUrl: string | null
  ownerId: string | null
  owner?: UserRef | null
  priceBookId: string | null
  /** Solo en el detalle. */
  priceBook?: UserRef | null
  externalId: string | null
}

export interface Contact extends Audited {
  accountId: string
  account?: UserRef
  name: string
  title: string | null
  email: string | null
  phone: string | null
  isPrimary: boolean
  description: string | null
  externalId: string | null
}

export type RelatedType = 'leads' | 'accounts' | 'contacts' | 'opportunities' | 'cases'
export type ActivityType = 'task' | 'call' | 'meeting' | 'note'
export type TaskStatus = 'pending' | 'in_progress' | 'completed'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface Activity extends Audited {
  type: ActivityType
  subject: string
  description: string | null
  dueAt: string | null
  endAt: string | null
  /** Lugar o enlace de la reunión. */
  location: string | null
  completedAt: string | null
  status: TaskStatus
  priority: TaskPriority
  /** Aplicación conectada que la creó, ej. "Claude". */
  createdVia: string | null
  /** Una tarea general no tiene registro relacionado. */
  relatedType: RelatedType | null
  relatedId: string | null
  relatedName?: string | null
  assignedToId: string | null
  assignedTo?: UserRef | null
}

/** Evento o tarea del calendario, propio o compartido. */
export interface CalendarItem extends Activity {
  canEdit: boolean
  canOpen: boolean
}

export interface CalendarShares {
  /** A quiénes les comparto mi calendario. */
  sharedWith: UserRef[]
  /** Quiénes me comparten el suyo. */
  sharedWithMe: UserRef[]
}

export type DocumentType = 'rut' | 'chamber_of_commerce' | 'legal_rep_id' | 'contract' | 'other'
export type DocumentStatus = 'pending' | 'approved' | 'rejected'

export interface CrmDocument extends Audited {
  parentType: 'leads' | 'accounts'
  parentId: string
  name: string
  type: DocumentType
  url: string
  status: DocumentStatus
}

export interface DocumentsResponse {
  documents: CrmDocument[]
  checklist: { type: DocumentType; status: DocumentStatus | 'missing' }[]
}

/** Cuerpo del 409 por posibles duplicados. */
export interface DuplicatesError {
  message: string
  duplicates: { leads?: Partial<Lead>[]; accounts?: Partial<Account>[] } | Partial<Account>[]
}

// ---------- Fase 3: oportunidades y cotizaciones ----------

export type ProductFamily = 'software' | 'services' | 'support'
export type BillingPeriod = 'one_time' | 'monthly' | 'yearly'

export interface Product extends Audited {
  name: string
  code: string | null
  family: ProductFamily
  price: number
  taxRate: number
  billingPeriod: BillingPeriod
  isActive: boolean
  description: string | null
  externalId: string | null
}

export type OpportunityStage = 'qualify' | 'present' | 'propose' | 'negotiate' | 'won' | 'lost'
export type OpportunityType = 'new_business' | 'renewal'

export interface Opportunity extends Audited {
  name: string
  accountId: string
  account?: UserRef
  contactId: string | null
  contact?: UserRef | null
  type: OpportunityType
  stage: OpportunityStage
  probability: number
  amount: number
  /** La cotización que define sus productos y su valor. */
  syncedQuoteId: string | null
  /** Solo en el detalle. */
  syncedQuote?: { id: string; number: string } | null
  /** Solo en el detalle. */
  items?: LineItem[]
  closeDate: string | null
  closedAt: string | null
  lostReason: string | null
  description: string | null
  ownerId: string | null
  owner?: UserRef | null
  externalId: string | null
}

export interface BoardColumn {
  stage: OpportunityStage
  count: number
  amount: number
  items: Opportunity[]
}

export interface OpportunityStats {
  openCount: number
  openAmount: number
  wonCount: number
  wonAmount: number
  wonRenewalAmount: number
}

export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected'

/** Producto de una cotización o de una oportunidad. */
export interface LineItem {
  id: string
  productId: string | null
  name: string
  description: string | null
  quantity: number
  unitPrice: number
  billingPeriod: BillingPeriod
  /** Condición que sale en el PDF; vacía: según el cobro. */
  condition: string | null
  discountRate: number
  taxRate: number
}

export interface Quote extends Audited {
  number: string
  opportunityId: string
  opportunity?: UserRef & {
    account?: UserRef & { email?: string | null }
    contact?: (UserRef & { email?: string | null }) | null
    stage: OpportunityStage; syncedQuoteId: string | null }
  status: QuoteStatus
  priceBookId: string | null
  priceBook?: UserRef | null
  validUntil: string | null
  notes: string | null
  subtotal: number
  discount: number
  tax: number
  total: number
  /** Solo en el detalle. */
  items?: LineItem[]
}

export type CompanyField = 'name' | 'taxId' | 'address' | 'city' | 'phone' | 'email' | 'website'
export type ClientField = 'taxId' | 'address' | 'city' | 'phone' | 'contact' | 'email'
export type QuoteField = 'date' | 'validUntil' | 'opportunity' | 'preparedBy'
export type ItemColumn = 'description' | 'quantity' | 'unitPrice' | 'billing' | 'discount' | 'tax'

/** Lo que define cómo se ve el PDF de una cotización. */
export interface QuoteDesign {
  title: string
  color: string
  /** Data URL; vacío: el logo de la empresa. */
  logo: string | null
  companyFields: CompanyField[]
  clientFields: ClientField[]
  quoteFields: QuoteField[]
  itemColumns: ItemColumn[]
  showNotes: boolean
  signature: string | null
  signerName: string | null
  signerRole: string | null
  clientSignature: boolean
}

/** Plantilla en la lista para elegir. */
export interface QuoteTemplateOption {
  id: string
  name: string
  isDefault: boolean
  updatedAt: string
}

export interface QuoteTemplate extends Audited, QuoteDesign {
  name: string
  isDefault: boolean
}

export interface PriceBook extends Audited {
  name: string
  description: string | null
  isActive: boolean
  /** Solo en el listado. */
  productCount?: number
  /** Solo en el detalle. */
  entries?: { id: string; productId: string; price: number; product: { id: string; name: string; price: number } }[]
}

// ---------- Servicio al cliente ----------

export type CaseStatus = 'new' | 'in_progress' | 'waiting' | 'closed'
export type CasePriority = 'low' | 'medium' | 'high' | 'urgent'
export type CaseType = 'question' | 'problem' | 'request' | 'billing'
export type CaseOrigin = 'phone' | 'whatsapp' | 'email' | 'web' | 'saas'

export interface SupportCase extends Audited {
  number: string
  subject: string
  description: string | null
  status: CaseStatus
  priority: CasePriority
  type: CaseType
  origin: CaseOrigin
  accountId: string | null
  account?: UserRef | null
  contactId: string | null
  contact?: UserRef | null
  ownerId: string | null
  owner?: UserRef | null
  resolution: string | null
  closedAt: string | null
  externalId: string | null
}

export interface CaseStats {
  open: number
  urgent: number
  unassigned: number
}
