import type { ClientField, CompanyField, ItemColumn, QuoteDesign, QuoteField } from '@/types/api'

export const COMPANY_FIELD_LABELS: Record<CompanyField, string> = {
  name: 'Nombre',
  taxId: 'Documento (NIT, C.C.…)',
  address: 'Dirección',
  city: 'Ciudad',
  phone: 'Teléfono',
  email: 'Correo',
  website: 'Sitio web',
}

export const CLIENT_FIELD_LABELS: Record<ClientField, string> = {
  taxId: 'Documento',
  address: 'Dirección',
  city: 'Ciudad',
  phone: 'Teléfono',
  contact: 'Contacto',
  email: 'Correo',
}

export const QUOTE_FIELD_OPTIONS: Record<QuoteField, string> = {
  date: 'Fecha',
  validUntil: 'Válida hasta',
  opportunity: 'Asunto (oportunidad)',
  preparedBy: 'Elaborada por',
}

export const ITEM_COLUMN_LABELS: Record<ItemColumn, string> = {
  description: 'Descripción del producto',
  quantity: 'Cantidad',
  unitPrice: 'Precio unitario',
  billing: 'Cobro (mensual, único…)',
  discount: 'Descuento, si hay',
  tax: 'IVA',
}

const keys = <K extends string>(labels: Record<K, string>) => Object.keys(labels) as K[]

/** Diseño de partida, igual al básico del backend (quote-template.entity.ts). */
export const DEFAULT_DESIGN: QuoteDesign = {
  title: 'Cotización',
  color: '#1F5C99',
  logo: null,
  companyFields: keys(COMPANY_FIELD_LABELS),
  clientFields: keys(CLIENT_FIELD_LABELS),
  quoteFields: ['date', 'validUntil'],
  itemColumns: keys(ITEM_COLUMN_LABELS),
  showNotes: true,
  signature: null,
  signerName: null,
  signerRole: null,
  clientSignature: true,
}
