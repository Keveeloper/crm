import { ACCOUNT_FIELD_LABELS, formatAccountHistory } from '@/features/accounts/config'
import { EVENT_FIELD_LABELS, formatEventHistory } from '@/features/calendar/config'
import { CASE_FIELD_LABELS, formatCaseHistory } from '@/features/cases/config'
import { CONTACT_FIELD_LABELS, formatContactHistory } from '@/features/contacts/config'
import { LEAD_FIELD_LABELS, formatLeadHistory } from '@/features/leads/config'
import { CALL_FIELD_LABELS, NOTE_FIELD_LABELS, formatLogHistory } from '@/features/logs/config'
import { OPPORTUNITY_FIELD_LABELS, formatOpportunityHistory } from '@/features/opportunities/config'
import { PRICE_BOOK_FIELD_LABELS, formatPriceBookHistory } from '@/features/pricebooks/config'
import { PRODUCT_FIELD_LABELS, formatProductHistory } from '@/features/products/config'
import { QUOTE_FIELD_LABELS, formatQuoteHistory } from '@/features/quotes/config'
import { TASK_FIELD_LABELS, formatTaskHistory } from '@/features/tasks/config'
import { USER_FIELD_LABELS, formatUserHistory } from '@/features/users/config'
import { ROLE_LABELS } from '@/lib/format'
import {
  ACCOUNT_TYPE_LABELS,
  BILLING_PERIOD_LABELS,
  CASE_ORIGIN_LABELS,
  CASE_PRIORITY_LABELS,
  CASE_STATUS_LABELS,
  CASE_TYPE_LABELS,
  INDUSTRY_LABELS,
  LEAD_SOURCE_LABELS,
  LEAD_STATUS_LABELS,
  OPPORTUNITY_TYPE_LABELS,
  PRODUCT_FAMILY_LABELS,
  QUOTE_STATUS_LABELS,
  STAGE_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
} from '@/lib/labels'
import type { AppModuleKey } from '@/types/api'

interface HistoryConfig {
  /** Nombre del registro en singular, para el encabezado. */
  label: string
  fields: Record<string, string>
  format: (field: string, value: string | null) => string | null
  /** Etiquetas de los valores de lista, para poder buscar por ellas. */
  values: Record<string, string>[]
  /** Campo que identifica el registro. */
  nameKey?: 'name' | 'number' | 'subject'
}

/** Cómo se muestra el historial de cada tipo de registro. */
const REGISTRY: Partial<Record<AppModuleKey, HistoryConfig>> = {
  leads: {
    label: 'Candidato',
    fields: LEAD_FIELD_LABELS,
    format: formatLeadHistory,
    values: [LEAD_STATUS_LABELS, LEAD_SOURCE_LABELS],
  },
  accounts: {
    label: 'Cuenta',
    fields: ACCOUNT_FIELD_LABELS,
    format: formatAccountHistory,
    values: [ACCOUNT_TYPE_LABELS, INDUSTRY_LABELS],
  },
  contacts: { label: 'Contacto', fields: CONTACT_FIELD_LABELS, format: formatContactHistory, values: [] },
  opportunities: {
    label: 'Oportunidad',
    fields: OPPORTUNITY_FIELD_LABELS,
    format: formatOpportunityHistory,
    values: [STAGE_LABELS, OPPORTUNITY_TYPE_LABELS],
  },
  quotes: {
    label: 'Cotización',
    fields: QUOTE_FIELD_LABELS,
    format: formatQuoteHistory,
    values: [QUOTE_STATUS_LABELS],
    nameKey: 'number',
  },
  products: {
    label: 'Producto',
    fields: PRODUCT_FIELD_LABELS,
    format: formatProductHistory,
    values: [PRODUCT_FAMILY_LABELS, BILLING_PERIOD_LABELS],
  },
  pricebooks: { label: 'Lista de precios', fields: PRICE_BOOK_FIELD_LABELS, format: formatPriceBookHistory, values: [] },
  cases: {
    label: 'Caso',
    fields: CASE_FIELD_LABELS,
    format: formatCaseHistory,
    values: [CASE_STATUS_LABELS, CASE_PRIORITY_LABELS, CASE_TYPE_LABELS, CASE_ORIGIN_LABELS],
    nameKey: 'number',
  },
  tasks: {
    label: 'Tarea',
    fields: TASK_FIELD_LABELS,
    format: formatTaskHistory,
    values: [TASK_STATUS_LABELS, TASK_PRIORITY_LABELS],
    nameKey: 'subject',
  },
  calendar: { label: 'Evento', fields: EVENT_FIELD_LABELS, format: formatEventHistory, values: [], nameKey: 'subject' },
  calls: { label: 'Llamada', fields: CALL_FIELD_LABELS, format: formatLogHistory, values: [], nameKey: 'subject' },
  notes: { label: 'Nota', fields: NOTE_FIELD_LABELS, format: formatLogHistory, values: [], nameKey: 'subject' },
  users: { label: 'Usuario', fields: USER_FIELD_LABELS, format: formatUserHistory, values: [ROLE_LABELS] },
}

export const historyConfig = (entityType: string) => REGISTRY[entityType as AppModuleKey]

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/**
 * Traduce lo que escribe la persona ("ganada", "$ 1.500.000", "15/01/2027") a lo que guarda
 * el historial (won, 1500000, 2027-01-15).
 */
export function historySearchParams(entityType: string, text: string, users: { id: string; name: string }[]) {
  const search = text.trim()
  const config = historyConfig(entityType)
  if (!search || !config) return {}
  const term = normalize(search)
  const matches = (labels: Record<string, string>) =>
    Object.entries(labels)
      .filter(([, label]) => normalize(label).includes(term))
      .map(([key]) => key)

  const fields = matches({ created: 'Registro creado', ...config.fields })
  const values = [...config.values.flatMap(matches), ...users.filter((u) => normalize(u.name).includes(term)).map((u) => u.id)]
  const date = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(search)
  const amount = /^\$?\s*\d{1,3}(\.\d{3})+(,\d+)?$/.test(search)
  return {
    search: date
      ? `${date[3]}-${date[2].padStart(2, '0')}-${date[1].padStart(2, '0')}`
      : amount
        ? search.replace(/[$\s.]/g, '').replace(',', '.')
        : search,
    fields: fields.join(',') || undefined,
    values: values.slice(0, 100).join(',') || undefined,
  }
}
