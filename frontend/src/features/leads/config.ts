import type { FieldSection } from '@/components/records/fields'
import { createCrudHooks } from '@/lib/crud'
import { LEAD_SOURCE_LABELS, LEAD_STATUS_LABELS, optionsOf } from '@/lib/labels'
import type { Lead } from '@/types/api'

export const leadsApi = createCrudHooks<Lead, Record<string, unknown>>('leads')

/** Estados que se pueden elegir a mano (Convertido solo se alcanza al convertir). */
export const LEAD_PATH = ['new', 'contacted', 'following_up', 'converted'] as const

export const LEAD_SECTIONS: FieldSection[] = [
  {
    title: 'Información del candidato',
    fields: [
      { key: 'name', label: 'Nombre', required: true },
      { key: 'title', label: 'Cargo' },
      { key: 'email', label: 'Correo', type: 'email' },
      { key: 'phone', label: 'Teléfono', type: 'tel' },
    ],
  },
  {
    title: 'Empresa',
    fields: [
      { key: 'company', label: 'Empresa' },
      { key: 'taxId', label: 'NIT o documento' },
      { key: 'city', label: 'Ciudad' },
      { key: 'website', label: 'Sitio web' },
    ],
  },
  {
    title: 'Seguimiento',
    fields: [
      {
        key: 'status',
        label: 'Estado',
        type: 'select',
        options: optionsOf(LEAD_STATUS_LABELS).filter((o) => o.value !== 'converted'),
      },
      { key: 'source', label: 'Origen', type: 'select', options: optionsOf(LEAD_SOURCE_LABELS) },
      { key: 'ownerId', label: 'Propietario', type: 'user' },
      { key: 'driveFolderUrl', label: 'Carpeta de Drive', type: 'url', placeholder: 'https://drive.google.com/…' },
      { key: 'description', label: 'Descripción', type: 'textarea' },
    ],
  },
]

export const LEAD_FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(LEAD_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f.label])),
  externalId: 'Id externo',
}

export function formatLeadHistory(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'status') return LEAD_STATUS_LABELS[value as Lead['status']] ?? value
  if (field === 'source') return LEAD_SOURCE_LABELS[value as Lead['source']] ?? value
  return value
}
