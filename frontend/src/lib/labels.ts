import type {
  AccountType,
  ActivityType,
  DocumentStatus,
  DocumentType,
  Industry,
  LeadSource,
  LeadStatus,
} from '@/types/api'

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'Nuevo',
  contacted: 'Contactado',
  following_up: 'En seguimiento',
  unqualified: 'No calificado',
  converted: 'Convertido',
}

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  web: 'Web',
  referral: 'Referido',
  event: 'Feria / evento',
  call: 'Llamada',
  saas: 'SaaS logístico',
  other: 'Otro',
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  prospect: 'Prospecto',
  customer: 'Cliente',
  partner: 'Socio',
}

export const INDUSTRY_LABELS: Record<Industry, string> = {
  transport: 'Transporte',
  technology: 'Tecnología',
  food: 'Alimentos',
  health: 'Salud',
  commerce: 'Comercio',
  other: 'Otro',
}

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  task: 'Tarea',
  call: 'Llamada',
  meeting: 'Reunión',
  note: 'Nota',
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  rut: 'RUT',
  chamber_of_commerce: 'Cámara de comercio',
  legal_rep_id: 'Cédula del representante legal',
  contract: 'Contrato',
  other: 'Otro',
}

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus | 'missing', string> = {
  missing: 'Falta',
  pending: 'Pendiente',
  approved: 'Aprobado',
  rejected: 'Rechazado',
}

/** Color del tag según el estado (como en la demo). */
export function statusColor(value: string): 'blue' | 'green' | 'orange' | 'gray' | 'red' {
  if (['converted', 'customer', 'approved'].includes(value)) return 'green'
  if (['new', 'prospect', 'pending'].includes(value)) return 'blue'
  if (['unqualified', 'missing'].includes(value)) return 'gray'
  if (value === 'rejected') return 'red'
  return 'orange'
}

/** Pares [valor, etiqueta] para un <select>. */
export const optionsOf = <K extends string>(labels: Record<K, string>) =>
  (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ value, label }))
