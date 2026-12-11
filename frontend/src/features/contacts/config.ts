import type { FieldSection } from '@/components/records/fields'
import { createCrudHooks } from '@/lib/crud'
import type { Contact } from '@/types/api'

export const contactsApi = createCrudHooks<Contact, Record<string, unknown>>('contacts')

export const CONTACT_SECTIONS: FieldSection[] = [
  {
    title: 'Información del contacto',
    fields: [
      { key: 'name', label: 'Nombre', required: true },
      { key: 'accountId', label: 'Cuenta', type: 'account', required: true },
      { key: 'title', label: 'Cargo' },
      { key: 'isPrimary', label: 'Contacto principal', type: 'checkbox', placeholder: 'Es el contacto principal de la cuenta' },
      { key: 'email', label: 'Correo', type: 'email' },
      { key: 'phone', label: 'Teléfono', type: 'tel' },
      { key: 'description', label: 'Descripción', type: 'textarea' },
    ],
  },
]

export const CONTACT_FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(CONTACT_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f.label])),
  externalId: 'Id externo',
}

export function formatContactHistory(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'isPrimary') return value === 'true' ? 'Sí' : 'No'
  return value
}
