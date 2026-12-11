import type { FieldSection } from '@/components/records/fields'
import { createCrudHooks } from '@/lib/crud'
import { fmtDateTime } from '@/lib/format'
import { CASE_ORIGIN_LABELS, CASE_PRIORITY_LABELS, CASE_STATUS_LABELS, CASE_TYPE_LABELS, optionsOf } from '@/lib/labels'
import type { CasePriority, SupportCase } from '@/types/api'

export const casesApi = createCrudHooks<SupportCase, Record<string, unknown>>('cases')

export const CASE_PATH = ['new', 'in_progress', 'waiting', 'closed'] as const

export const PRIORITY_COLORS: Record<CasePriority, 'gray' | 'blue' | 'orange' | 'red'> = {
  low: 'gray',
  medium: 'blue',
  high: 'orange',
  urgent: 'red',
}

export const NEW_CASE = { priority: 'medium', type: 'question', origin: 'phone' }

/** Al crear: la solución se escribe cuando se cierra. */
export const NEW_CASE_SECTIONS: FieldSection[] = [
  {
    title: 'Información del caso',
    fields: [
      { key: 'subject', label: 'Asunto', required: true, wide: true },
      { key: 'accountId', label: 'Cuenta', type: 'account' },
      { key: 'contactId', label: 'Contacto', type: 'contact' },
      { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(CASE_PRIORITY_LABELS) },
      { key: 'type', label: 'Tipo', type: 'select', options: optionsOf(CASE_TYPE_LABELS) },
      { key: 'origin', label: 'Origen', type: 'select', options: optionsOf(CASE_ORIGIN_LABELS) },
      { key: 'ownerId', label: 'Responsable', type: 'user' },
      { key: 'description', label: 'Descripción', type: 'textarea' },
    ],
  },
]

export const CASE_SECTIONS: FieldSection[] = [
  ...NEW_CASE_SECTIONS,
  { title: 'Solución', fields: [{ key: 'resolution', label: 'Cómo se resolvió', type: 'textarea' }] },
]

export const CASE_FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(CASE_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f.label])),
  status: 'Estado',
  closedAt: 'Cerrado el',
  externalId: 'Id externo',
}

const VALUE_LABELS: Record<string, Record<string, string>> = {
  status: CASE_STATUS_LABELS,
  priority: CASE_PRIORITY_LABELS,
  type: CASE_TYPE_LABELS,
  origin: CASE_ORIGIN_LABELS,
}

export function formatCaseHistory(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'closedAt') return fmtDateTime(value)
  return VALUE_LABELS[field]?.[value] ?? value
}
