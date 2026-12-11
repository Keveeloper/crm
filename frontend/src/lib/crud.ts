import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Paginated } from '@/types/api'

export type ListParams = Record<string, string | number | boolean | undefined>

/**
 * Hooks de TanStack Query para un recurso REST estándar de la API:
 * GET /recurso, GET /recurso/:id, POST, PATCH /:id, DELETE /:id.
 * El historial del registro se refresca al actualizar.
 */
export function createCrudHooks<T extends { id: string }, TInput = Partial<T>>(resource: string) {
  const key = [resource]

  return {
    useList(params: ListParams) {
      return useQuery({
        queryKey: [...key, 'list', params],
        queryFn: async () => (await api.get<Paginated<T>>(`/${resource}`, { params })).data,
        placeholderData: keepPreviousData,
      })
    },

    useOne(id: string | undefined) {
      return useQuery({
        queryKey: [...key, id],
        enabled: !!id,
        queryFn: async () => (await api.get<T>(`/${resource}/${id}`)).data,
      })
    },

    useCreate() {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: async ({ data, allowDuplicates }: { data: TInput; allowDuplicates?: boolean }) =>
          (await api.post<T>(`/${resource}`, data, { params: allowDuplicates ? { allowDuplicates } : {} })).data,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
      })
    },

    useUpdate(id: string) {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: async (data: TInput) => (await api.patch<T>(`/${resource}/${id}`, data)).data,
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: key })
          queryClient.invalidateQueries({ queryKey: ['history', resource, id] })
        },
      })
    },

    useRemove() {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: async (id: string) => api.delete(`/${resource}/${id}`),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
      })
    },
  }
}

/** Usuarios activos para elegir propietario / responsable. */
export function useUserOptions() {
  return useQuery({
    queryKey: ['users', 'lookup'],
    queryFn: async () => (await api.get<{ id: string; name: string }[]>('/users/lookup')).data,
    staleTime: 5 * 60_000,
  })
}

/** Búsqueda de cuentas para selectores. */
export function useAccountOptions(search: string) {
  return useQuery({
    queryKey: ['accounts', 'lookup', search],
    queryFn: async () =>
      (await api.get<{ id: string; name: string; taxId: string | null }[]>('/accounts/lookup', { params: { search } }))
        .data,
    placeholderData: keepPreviousData,
  })
}

/** Listas de precios activas para selectores. */
export function usePriceBookOptions(enabled = true) {
  return useQuery({
    queryKey: ['pricebooks', 'list', 'options'],
    enabled,
    queryFn: async () =>
      (await api.get<Paginated<{ id: string; name: string }>>('/pricebooks', { params: { activeOnly: true, limit: 100 } })).data.data,
  })
}

/** Contactos de una cuenta para selectores. */
export function useContactOptions(accountId: string | null | undefined) {
  return useQuery({
    queryKey: ['contacts', 'list', 'options', accountId],
    enabled: !!accountId,
    queryFn: async () =>
      (await api.get<Paginated<{ id: string; name: string }>>('/contacts', { params: { accountId, limit: 100 } })).data.data,
  })
}
