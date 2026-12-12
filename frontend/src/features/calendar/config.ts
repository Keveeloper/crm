import type { FieldSection } from '@/components/records/fields'
import { createCrudHooks } from '@/lib/crud'
import { fmtDateTime } from '@/lib/format'
import type { CalendarItem } from '@/types/api'

/** Un evento es una actividad de tipo reunión: también sale en el panel "Actividad" de su registro. */
export const calendarApi = createCrudHooks<CalendarItem, Record<string, unknown>>('calendar', ['activities'])

export const EVENT_SECTIONS: FieldSection[] = [
  {
    title: 'Información del evento',
    fields: [
      { key: 'subject', label: 'Asunto', required: true, wide: true },
      { key: 'dueAt', label: 'Empieza', type: 'datetime', required: true },
      { key: 'endAt', label: 'Termina (vacío: dura 1 hora)', type: 'datetime' },
      { key: 'related', label: 'Relacionado con', type: 'related', wide: true },
      { key: 'location', label: 'Lugar o enlace', placeholder: 'Oficina, Google Meet…' },
      { key: 'assignedToId', label: 'Calendario de', type: 'user', required: true },
      { key: 'description', label: 'Descripción', type: 'textarea' },
    ],
  },
]

/** En el detalle no hace falta explicar cómo se llena el campo. */
export const EVENT_DETAIL_SECTIONS: FieldSection[] = EVENT_SECTIONS.map((s) => ({
  ...s,
  fields: s.fields.map((f) => (f.key === 'endAt' ? { ...f, label: 'Termina' } : f)),
}))

export const EVENT_FIELD_LABELS: Record<string, string> = Object.fromEntries(
  EVENT_DETAIL_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f.label]),
)

export function formatEventHistory(field: string, value: string | null) {
  return value !== null && (field === 'dueAt' || field === 'endAt') ? fmtDateTime(value) : value
}

/** "15/01/2027, 2:30 p. m. – 3:30 p. m." (o con las dos fechas, si termina otro día). */
export function fmtEventTime({ dueAt, endAt }: Pick<CalendarItem, 'dueAt' | 'endAt'>) {
  if (!dueAt || !endAt) return fmtDateTime(dueAt)
  const start = new Date(dueAt)
  const end = new Date(endAt)
  const sameDay = start.toDateString() === end.toDateString()
  return `${fmtDateTime(dueAt)} – ${sameDay ? end.toLocaleTimeString('es-CO', { timeStyle: 'short' }) : fmtDateTime(endAt)}`
}

export const MY_COLOR = '#1F5C99'
const SHARED_COLORS = ['#7A3EE8', '#0E9384', '#E0620B', '#C11FB0', '#067647', '#E11D48', '#1A7BC4', '#B54708']
export const sharedColor = (index: number) => SHARED_COLORS[index % SHARED_COLORS.length]
