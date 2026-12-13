import type { FieldSection } from '@/components/records/fields'
import { createCrudHooks } from '@/lib/crud'
import { fmtMoney } from '@/lib/format'
import { BILLING_PERIOD_LABELS, PRODUCT_FAMILY_LABELS, optionsOf } from '@/lib/labels'
import type { Product } from '@/types/api'

export const productsApi = createCrudHooks<Product, Record<string, unknown>>('products')

export const PRODUCT_SECTIONS: FieldSection[] = [
  {
    title: 'Información del producto',
    fields: [
      { key: 'name', label: 'Nombre', required: true },
      { key: 'code', label: 'Código', placeholder: 'LGK-001' },
      { key: 'family', label: 'Familia', type: 'select', options: optionsOf(PRODUCT_FAMILY_LABELS) },
      { key: 'billingPeriod', label: 'Cobro', type: 'select', options: optionsOf(BILLING_PERIOD_LABELS) },
      { key: 'price', label: 'Precio sin IVA', type: 'money', required: true },
      { key: 'taxRate', label: 'IVA (%)', type: 'number', suffix: '%', max: 100 },
      { key: 'isActive', label: 'Activo', type: 'checkbox', placeholder: 'Se puede cotizar' },
      { key: 'externalId', label: 'Id en el SaaS' },
      { key: 'description', label: 'Descripción', type: 'textarea' },
    ],
  },
]

/** Valores iniciales de un producto nuevo. */
export const NEW_PRODUCT = { family: 'software', billingPeriod: 'monthly', taxRate: 19, isActive: true }

export const PRODUCT_FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(PRODUCT_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f.label])),
  // Ya no existe; se conserva para leer los cambios viejos del historial.
  proposal: 'Propuesta para el PDF',
}

export function formatProductHistory(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'family') return PRODUCT_FAMILY_LABELS[value as Product['family']] ?? value
  if (field === 'billingPeriod') return BILLING_PERIOD_LABELS[value as Product['billingPeriod']] ?? value
  if (field === 'price') return fmtMoney(value)
  if (field === 'proposal') return value === 'removed' ? 'Quitada' : 'Actualizada'
  if (field === 'isActive') return value === 'true' ? 'Sí' : 'No'
  return value
}
