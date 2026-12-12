import { toLocalInput } from '@/lib/format'

/**
 * Definición de campos de un objeto (candidato, cuenta, contacto).
 * Con esto se arman el formulario de crear/editar y la vista de detalle.
 */
export type FieldType = 'text' | 'email' | 'tel' | 'url' | 'textarea' | 'select' | 'user' | 'account' | 'contact' | 'pricebook' | 'checkbox' | 'number' | 'money' | 'date' | 'datetime' | 'related'

export interface FieldDef {
  key: string
  label: string
  type?: FieldType
  required?: boolean
  options?: { value: string; label: string }[]
  /** Ocupa las dos columnas del formulario. */
  wide?: boolean
  placeholder?: string
  /** Unidad de un número (ej. "%"). */
  suffix?: string
  min?: number
  max?: number
}

export interface FieldSection {
  title: string
  fields: FieldDef[]
}

/** Valores iniciales para el formulario de edición a partir del registro. */
export function formValuesOf(sections: FieldSection[], record: Record<string, unknown>) {
  const valueOf = (f: FieldDef) => {
    if (f.type === 'related') return record.relatedId ? `${record.relatedType}:${record.relatedId}` : ''
    const value = record[f.key] ?? ''
    return f.type === 'datetime' && value ? toLocalInput(value as string) : value
  }
  return Object.fromEntries(sections.flatMap((s) => s.fields).map((f) => [f.key, valueOf(f)]))
}
