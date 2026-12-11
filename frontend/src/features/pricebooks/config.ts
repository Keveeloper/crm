import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { FieldSection } from '@/components/records/fields'
import { api } from '@/lib/api'
import { createCrudHooks } from '@/lib/crud'
import { fmtMoney } from '@/lib/format'
import type { PriceBook } from '@/types/api'

export const priceBooksApi = createCrudHooks<PriceBook, Record<string, unknown>>('pricebooks')

/** Guarda todos los precios de la lista (los que no se envían se quitan). */
export function useSavePrices(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (entries: { productId: string; price: number }[]) =>
      (await api.put<PriceBook>(`/pricebooks/${id}/entries`, { entries })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pricebooks'] })
      queryClient.invalidateQueries({ queryKey: ['history', 'pricebooks', id] })
    },
  })
}

export const PRICE_BOOK_SECTIONS: FieldSection[] = [
  {
    title: 'Información de la lista',
    fields: [
      { key: 'name', label: 'Nombre', required: true, placeholder: 'Clientes fundadores' },
      { key: 'isActive', label: 'Activa', type: 'checkbox', placeholder: 'Se puede usar en cotizaciones' },
      { key: 'description', label: 'Descripción', type: 'textarea' },
    ],
  },
]

export const PRICE_BOOK_FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(PRICE_BOOK_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f.label])),
  price: 'Precio',
}

export function formatPriceBookHistory(field: string, value: string | null) {
  if (value === null) return null
  if (field === 'isActive') return value === 'true' ? 'Sí' : 'No'
  if (field === 'price') {
    // Se guarda como "Plan Básico: 650000".
    const at = value.lastIndexOf(': ')
    return `${value.slice(0, at)}: ${fmtMoney(value.slice(at + 2))}`
  }
  return value
}
