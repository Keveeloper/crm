import type { FieldSection } from '@/components/records/fields'
import { createCrudHooks } from '@/lib/crud'
import { fmtDateTime } from '@/lib/format'
import type { Activity, AppModuleKey } from '@/types/api'

/** Llamadas y notas: actividades que registran algo que ya pasó. Comparten las mismas pantallas. */
interface LogConfig {
  module: Extract<AppModuleKey, 'calls' | 'notes'>
  singular: string
  plural: string
  api: ReturnType<typeof createCrudHooks<Activity, Record<string, unknown>>>
  sections: FieldSection[]
}

const related = { key: 'related', label: 'Relacionado con', type: 'related', wide: true } as const

export const CALLS: LogConfig = {
  module: 'calls',
  singular: 'Llamada',
  plural: 'Llamadas',
  api: createCrudHooks<Activity, Record<string, unknown>>('calls', ['activities']),
  sections: [
    {
      title: 'Información de la llamada',
      fields: [
        { key: 'subject', label: 'Asunto', required: true, wide: true },
        related,
        { key: 'dueAt', label: 'Fecha y hora', type: 'datetime' },
        { key: 'assignedToId', label: 'Hecha por', type: 'user' },
        { key: 'description', label: 'Qué se habló', type: 'textarea' },
      ],
    },
  ],
}

export const NOTES: LogConfig = {
  module: 'notes',
  singular: 'Nota',
  plural: 'Notas',
  api: createCrudHooks<Activity, Record<string, unknown>>('notes', ['activities']),
  sections: [
    {
      title: 'Información de la nota',
      fields: [
        { key: 'subject', label: 'Título', required: true, wide: true },
        related,
        { key: 'description', label: 'Contenido', type: 'textarea' },
      ],
    },
  ],
}

/** Cuándo pasó: la fecha de la llamada o, si no la tiene, cuándo se registró. */
export const happenedAt = (a: Activity) => fmtDateTime(a.dueAt ?? a.createdAt)
export const authorOf = (a: Activity) => (a.type === 'call' ? (a.assignedTo?.name ?? 'Sin asignar') : (a.createdBy?.name ?? 'Sistema'))

const labelsOf = ({ sections }: LogConfig) => Object.fromEntries(sections.flatMap((s) => s.fields).map((f) => [f.key, f.label]))
export const CALL_FIELD_LABELS = labelsOf(CALLS)
export const NOTE_FIELD_LABELS = labelsOf(NOTES)

export function formatLogHistory(field: string, value: string | null) {
  return value !== null && field === 'dueAt' ? fmtDateTime(value) : value
}
