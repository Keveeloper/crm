import { AxiosError } from 'axios'
import { toast } from 'sonner'
import type { FieldSection } from '@/components/records/fields'
import { errorMessage } from '@/lib/api'
import { createCrudHooks } from '@/lib/crud'
import { fmtDateTime, fmtDay, fmtMoney } from '@/lib/format'
import { OPPORTUNITY_TYPE_LABELS, STAGE_LABELS, optionsOf } from '@/lib/labels'
import type { Opportunity, OpportunityStage } from '@/types/api'

export const opportunitiesApi = createCrudHooks<Opportunity, Record<string, unknown>>('opportunities', ['quotes'])

/** Alerta cuando la API no deja cambiar la etapa (409: falta la cotización aceptada para ganarla). */
export function toastStageError(error: unknown, stage: OpportunityStage) {
  if (stage === 'won' && error instanceof AxiosError && error.response?.status === 409)
    toast.warning('Todavía no se puede cerrar como ganada', { description: `${errorMessage(error)}.` })
  else toast.error(errorMessage(error))
}

/** Etapas de la ruta; "Perdida" se marca aparte porque pide el motivo. */
export const STAGE_PATH = ['qualify', 'present', 'propose', 'negotiate', 'won'] as const

export const OPPORTUNITY_SECTIONS: FieldSection[] = [
  {
    title: 'Información de la oportunidad',
    fields: [
      { key: 'name', label: 'Nombre', required: true, wide: true },
      { key: 'accountId', label: 'Cuenta', type: 'account', required: true },
      { key: 'contactId', label: 'Contacto', type: 'contact' },
      { key: 'type', label: 'Tipo', type: 'select', options: optionsOf(OPPORTUNITY_TYPE_LABELS) },
      { key: 'ownerId', label: 'Propietario', type: 'user' },
    ],
  },
  {
    title: 'Valor y cierre',
    fields: [
      { key: 'amount', label: 'Valor sin IVA', type: 'money' },
      { key: 'closeDate', label: 'Fecha estimada de cierre', type: 'date' },
      { key: 'probability', label: 'Probabilidad (%)', type: 'number', suffix: '%', max: 100 },
      { key: 'description', label: 'Descripción', type: 'textarea' },
    ],
  },
]

/** Con una cotización sincronizada, el valor lo define ella. */
export const SYNCED_OPPORTUNITY_SECTIONS: FieldSection[] = OPPORTUNITY_SECTIONS.map((s) => ({
  ...s,
  fields: s.fields.filter((f) => f.key !== 'amount'),
}))

/** Al crear, la probabilidad la pone la etapa. */
export const NEW_OPPORTUNITY_SECTIONS: FieldSection[] = OPPORTUNITY_SECTIONS.map((s) => ({
  ...s,
  fields: s.fields.filter((f) => f.key !== 'probability'),
}))

export const OPPORTUNITY_FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(OPPORTUNITY_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f.label])),
  stage: 'Etapa',
  syncedQuoteId: 'Cotización sincronizada',
  closedAt: 'Cerrada el',
  lostReason: 'Motivo de pérdida',
  externalId: 'Id externo',
}

export function formatOpportunityHistory(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'stage') return STAGE_LABELS[value as Opportunity['stage']] ?? value
  if (field === 'type') return OPPORTUNITY_TYPE_LABELS[value as Opportunity['type']] ?? value
  if (field === 'amount') return fmtMoney(value)
  if (field === 'closeDate') return fmtDay(value)
  if (field === 'closedAt') return fmtDateTime(value)
  return value
}
