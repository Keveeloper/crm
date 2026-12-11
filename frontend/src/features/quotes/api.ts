import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { api, errorMessage } from '@/lib/api'
import { createCrudHooks } from '@/lib/crud'
import { useAuthStore } from '@/stores/auth.store'
import type { Quote, QuoteStatus } from '@/types/api'

export const quotesApi = createCrudHooks<Quote, Record<string, unknown>>('quotes')

const VALID_DAYS = 30

/** Crea una cotización en borrador (válida 30 días, con las condiciones de la empresa) y la abre. */
export function useNewQuote() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const notes = useAuthStore((s) => s.organization?.quoteTerms)
  return useMutation({
    mutationFn: async (opportunityId: string) => {
      const date = new Date()
      date.setDate(date.getDate() + VALID_DAYS)
      const pad = (n: number) => String(n).padStart(2, '0')
      const validUntil = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
      return (await api.post<Quote>('/quotes', { opportunityId, validUntil, notes: notes || null })).data
    },
    onSuccess: (quote) => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] })
      navigate(`/quotes/${quote.id}`)
    },
    onError: (e) => toast.error(errorMessage(e)),
  })
}

export function useQuoteStatus(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (status: QuoteStatus) => (await api.patch<Quote>(`/quotes/${id}/status`, { status })).data,
    // Aceptarla cambia también el valor de la oportunidad.
    onSettled: () => {
      for (const key of ['quotes', 'opportunities', 'history']) queryClient.invalidateQueries({ queryKey: [key] })
    },
    onError: (e) => toast.error(errorMessage(e)),
  })
}

/** Descarga el PDF (la petición necesita el token, por eso no es un enlace normal). */
export function useQuotePdf() {
  return useMutation({
    mutationFn: async (quote: Quote) => {
      const { data } = await api.get<Blob>(`/quotes/${quote.id}/pdf`, { responseType: 'blob' })
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url
      link.download = `${quote.number}.pdf`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    },
    onError: () => toast.error('No se pudo generar el PDF'),
  })
}
