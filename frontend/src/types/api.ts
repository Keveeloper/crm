// Tipos de la API del backend (mantener sincronizados con los DTOs/entidades).

export const APP_MODULES = [
  'dashboard',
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
}

export interface Organization {
  id: string
  name: string
  taxId: string | null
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

export type RelatedType = 'leads' | 'accounts' | 'contacts'
export type ActivityType = 'task' | 'call' | 'meeting' | 'note'

export interface Activity extends Audited {
  type: ActivityType
  subject: string
  description: string | null
  dueAt: string | null
  endAt: string | null
  completedAt: string | null
  relatedType: RelatedType
  relatedId: string
  relatedName?: string | null
  assignedToId: string | null
  assignedTo?: UserRef | null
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
