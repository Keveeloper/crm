import type {
  AccountType,
  ActivityType,
  BillingPeriod,
  CaseOrigin,
  CasePriority,
  CaseStatus,
  CaseType,
  DocumentStatus,
  DocumentType,
  Industry,
  LeadSource,
  LeadStatus,
  OpportunityStage,
  OpportunityType,
  ProductFamily,
  QuoteStatus,
  RelatedType,
  TaskPriority,
  TaskStatus,
  TaxIdType,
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

export const TAX_ID_TYPE_LABELS: Record<TaxIdType, string> = {
  NIT: 'NIT',
  'C.C.': 'C.C. (cédula de ciudadanía)',
  'C.E.': 'C.E. (cédula de extranjería)',
  Pasaporte: 'Pasaporte',
  RUT: 'RUT',
  RUC: 'RUC',
  RFC: 'RFC',
  CUIT: 'CUIT',
  RIF: 'RIF',
  CNPJ: 'CNPJ',
  'Tax ID': 'Tax ID',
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

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pendiente',
  in_progress: 'En curso',
  completed: 'Completada',
}

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
}

/** Registros a los que se puede ligar una tarea. */
export const RELATED_TYPE_LABELS: Record<RelatedType, string> = {
  leads: 'Candidato',
  accounts: 'Cuenta',
  contacts: 'Contacto',
  opportunities: 'Oportunidad',
  cases: 'Caso',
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

export const PRODUCT_FAMILY_LABELS: Record<ProductFamily, string> = {
  software: 'Software',
  services: 'Servicios',
  support: 'Soporte',
}

export const BILLING_PERIOD_LABELS: Record<BillingPeriod, string> = {
  one_time: 'Pago único',
  monthly: 'Mensual',
  yearly: 'Anual',
}

export const STAGE_LABELS: Record<OpportunityStage, string> = {
  qualify: 'Calificar',
  present: 'Presentar',
  propose: 'Proponer',
  negotiate: 'Negociar',
  won: 'Ganada',
  lost: 'Perdida',
}

export const OPPORTUNITY_TYPE_LABELS: Record<OpportunityType, string> = {
  new_business: 'Nueva venta',
  renewal: 'Renovación',
}

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  draft: 'Borrador',
  sent: 'Enviada',
  accepted: 'Aceptada',
  rejected: 'Rechazada',
}

export const CASE_STATUS_LABELS: Record<CaseStatus, string> = {
  new: 'Nuevo',
  in_progress: 'En proceso',
  waiting: 'Esperando al cliente',
  closed: 'Cerrado',
}

export const CASE_PRIORITY_LABELS: Record<CasePriority, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  urgent: 'Urgente',
}

export const CASE_TYPE_LABELS: Record<CaseType, string> = {
  question: 'Pregunta',
  problem: 'Falla',
  request: 'Solicitud',
  billing: 'Facturación',
}

export const CASE_ORIGIN_LABELS: Record<CaseOrigin, string> = {
  phone: 'Teléfono',
  whatsapp: 'WhatsApp',
  email: 'Correo',
  web: 'Web',
  saas: 'SaaS logístico',
}

/** Color del tag según el estado (como en la demo). */
export function statusColor(value: string): 'blue' | 'green' | 'orange' | 'gray' | 'red' {
  if (['converted', 'customer', 'approved', 'won', 'accepted', 'closed', 'completed'].includes(value)) return 'green'
  if (['new', 'prospect', 'pending', 'qualify', 'draft'].includes(value)) return 'blue'
  if (['unqualified', 'missing'].includes(value)) return 'gray'
  if (['rejected', 'lost'].includes(value)) return 'red'
  return 'orange'
}

/** Pares [valor, etiqueta] para un <select>. */
export const optionsOf = <K extends string>(labels: Record<K, string>) =>
  (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ value, label }))
