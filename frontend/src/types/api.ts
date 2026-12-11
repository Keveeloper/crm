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
