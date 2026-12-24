import { fmtDay, fmtMoney } from '@/lib/format'
import { QUOTE_STATUS_LABELS } from '@/lib/labels'
import type { Quote, QuoteStatus } from '@/types/api'

/** ¿Es la que define los productos y el valor de su oportunidad? */
export const isSynced = (quote: Quote) => quote.opportunity?.syncedQuoteId === quote.id

/** Con ella se ganó la oportunidad: cambiarla descuadraría los informes (el backend también lo impide). */
export const isLocked = (quote: Quote) => quote.opportunity?.stage === 'won' && isSynced(quote)

/** Pasos de la barra de estado; "Rechazada" va aparte, como en oportunidades. */
export const QUOTE_PATH: readonly QuoteStatus[] = ['draft', 'sent', 'accepted']

export const QUOTE_FIELD_LABELS: Record<string, string> = {
  status: 'Estado',
  priceBookId: 'Lista de precios',
  validUntil: 'Válida hasta',
  notes: 'Notas',
  subtotal: 'Subtotal',
  discount: 'Descuento',
  tax: 'IVA',
  total: 'Total',
  sentTo: 'Enviada por correo a',
}

export function formatQuoteHistory(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'status') return QUOTE_STATUS_LABELS[value as QuoteStatus] ?? value
  if (field === 'validUntil') return fmtDay(value)
  if (['subtotal', 'discount', 'tax', 'total'].includes(field)) return fmtMoney(value)
  return value
}

/** Otra persona guardó los productos mientras tanto: la línea ya no existe. */
export const LINES_CHANGED = 'Alguien más cambió los productos: cierra e inténtalo de nuevo'
