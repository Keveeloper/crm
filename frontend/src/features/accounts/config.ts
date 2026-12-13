import type { FieldSection } from '@/components/records/fields'
import { createCrudHooks } from '@/lib/crud'
import { ACCOUNT_TYPE_LABELS, INDUSTRY_LABELS, TAX_ID_TYPE_LABELS, optionsOf } from '@/lib/labels'
import type { Account } from '@/types/api'

export const accountsApi = createCrudHooks<Account, Record<string, unknown>>('accounts')

export const ACCOUNT_SECTIONS: FieldSection[] = [
  {
    title: 'Información de la cuenta',
    fields: [
      { key: 'name', label: 'Nombre', required: true },
      { key: 'taxIdType', label: 'Tipo de documento', type: 'select', options: optionsOf(TAX_ID_TYPE_LABELS) },
      { key: 'taxId', label: 'Número de documento' },
      { key: 'type', label: 'Tipo', type: 'select', options: optionsOf(ACCOUNT_TYPE_LABELS) },
      { key: 'industry', label: 'Industria', type: 'select', options: optionsOf(INDUSTRY_LABELS) },
      { key: 'ownerId', label: 'Propietario', type: 'user' },
      { key: 'website', label: 'Sitio web' },
      { key: 'priceBookId', label: 'Lista de precios', type: 'pricebook' },
    ],
  },
  {
    title: 'Contacto y ubicación',
    fields: [
      { key: 'phone', label: 'Teléfono', type: 'tel' },
      { key: 'email', label: 'Correo', type: 'email' },
      { key: 'address', label: 'Dirección' },
      { key: 'city', label: 'Ciudad' },
      { key: 'driveFolderUrl', label: 'Carpeta de Drive', type: 'url', wide: true, placeholder: 'https://drive.google.com/…' },
      { key: 'description', label: 'Descripción', type: 'textarea' },
    ],
  },
]

export const ACCOUNT_FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(ACCOUNT_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f.label])),
  externalId: 'Id externo',
}

export function formatAccountHistory(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'type') return ACCOUNT_TYPE_LABELS[value as Account['type']] ?? value
  if (field === 'industry') return INDUSTRY_LABELS[value as NonNullable<Account['industry']>] ?? value
  return value
}
