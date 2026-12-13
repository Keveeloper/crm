import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { QuoteDesign, QuoteTemplate, QuoteTemplateOption } from '@/types/api'

type TemplateInput = Partial<QuoteDesign> & { name?: string; isDefault?: true }

/** Plantillas para elegir; la predeterminada va primero. */
export function useQuoteTemplates() {
  return useQuery({
    queryKey: ['quote-templates'],
    queryFn: async () => (await api.get<QuoteTemplateOption[]>('/quote-templates')).data,
  })
}

/** Plantilla completa, con sus imágenes. Solo administradores. */
export function useQuoteTemplate(id: string | undefined) {
  return useQuery({
    queryKey: ['quote-templates', id],
    enabled: !!id,
    queryFn: async () => (await api.get<QuoteTemplate>(`/quote-templates/${id}`)).data,
  })
}

/** Crea la plantilla, o la actualiza si se pasa su id. */
export function useSaveQuoteTemplate(id?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: TemplateInput) =>
      (id ? await api.patch<QuoteTemplate>(`/quote-templates/${id}`, input) : await api.post<QuoteTemplate>('/quote-templates', input)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['quote-templates'] }),
  })
}

export function useRemoveQuoteTemplate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/quote-templates/${id}`),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: ['quote-templates', id] })
      queryClient.invalidateQueries({ queryKey: ['quote-templates'], exact: true })
    },
  })
}

export const fetchPreview = async (design: QuoteDesign) =>
  (await api.post<Blob>('/quote-templates/preview', design, { responseType: 'blob' })).data

/** PDF de ejemplo con el diseño actual, sin guardarlo. */
export function useTemplatePreview(design: QuoteDesign, enabled: boolean) {
  return useQuery({
    queryKey: ['quote-template-preview', design],
    enabled,
    queryFn: () => fetchPreview(design),
    placeholderData: keepPreviousData,
    gcTime: 0,
    retry: false,
  })
}
