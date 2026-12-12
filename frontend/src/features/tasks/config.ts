import type { FieldSection } from '@/components/records/fields'
import { createCrudHooks } from '@/lib/crud'
import { fmtDateTime } from '@/lib/format'
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, optionsOf } from '@/lib/labels'
import type { Activity, TaskPriority, TaskStatus } from '@/types/api'

/** Una tarea es una actividad: lo que cambia aquí se ve en el panel "Actividad" del registro, y al revés. */
export const tasksApi = createCrudHooks<Activity, Record<string, unknown>>('tasks', ['activities', 'calendar'])

export const TASK_PATH: readonly TaskStatus[] = ['pending', 'in_progress', 'completed']

export const TASK_PRIORITY_COLORS: Record<TaskPriority, 'gray' | 'blue' | 'red'> = {
  low: 'gray',
  medium: 'blue',
  high: 'red',
}

export const isOverdue = (a: Activity) => a.type === 'task' && !a.completedAt && !!a.dueAt && new Date(a.dueAt) < new Date()

export const TASK_SECTIONS: FieldSection[] = [
  {
    title: 'Información de la tarea',
    fields: [
      { key: 'subject', label: 'Asunto', required: true, wide: true },
      { key: 'related', label: 'Relacionado con', type: 'related', wide: true },
      { key: 'dueAt', label: 'Fecha límite', type: 'datetime' },
      { key: 'priority', label: 'Prioridad', type: 'select', options: optionsOf(TASK_PRIORITY_LABELS) },
      { key: 'assignedToId', label: 'Asignada a', type: 'user' },
      { key: 'description', label: 'Descripción', type: 'textarea' },
    ],
  },
]

/** El formulario maneja el registro relacionado como `tipo:id`; la API lo recibe en dos campos. */
export function toTaskInput({ related, ...values }: Record<string, unknown>) {
  if (related === undefined) return values
  const [relatedType, relatedId] = related ? String(related).split(':') : [null, null]
  return { ...values, relatedType, relatedId }
}

export const TASK_FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(TASK_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f.label])),
  status: 'Estado',
}

export function formatTaskHistory(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'dueAt') return fmtDateTime(value)
  if (field === 'status') return TASK_STATUS_LABELS[value as TaskStatus] ?? value
  if (field === 'priority') return TASK_PRIORITY_LABELS[value as TaskPriority] ?? value
  return value
}
