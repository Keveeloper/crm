import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Paginated, RelatedType } from '@/types/api'

export type ListParams = Record<string, string | number | boolean | undefined>

/**
 * Hooks de TanStack Query para un recurso REST estándar de la API:
 * GET /recurso, GET /recurso/:id, POST, PATCH /:id, DELETE /:id.
 * El historial del registro se refresca al actualizar.
 * `alsoRefresh`: otros recursos que muestran los mismos datos (ej. tareas y actividades).
 */
export function createCrudHooks<T extends { id: string }, TInput = Partial<T>>(resource: string, alsoRefresh: string[] = []) {
  const key = [resource]
  const refresh = (queryClient: QueryClient) => {
    for (const r of [resource, ...alsoRefresh]) queryClient.invalidateQueries({ queryKey: [r] })
  }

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
        onSuccess: () => refresh(queryClient),
      })
    },

    useUpdate(id: string) {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: async (data: TInput) => (await api.patch<T>(`/${resource}/${id}`, data)).data,
        onSuccess: () => {
          refresh(queryClient)
          queryClient.invalidateQueries({ queryKey: ['history', resource, id] })
        },
      })
    },

    useRemove() {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: async (id: string) => api.delete(`/${resource}/${id}`),
        onSuccess: () => refresh(queryClient),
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
      (await api.get<{ id: string; name: string; taxIdType: string; taxId: string | null }[]>('/accounts/lookup', { params: { search } }))
        .data,
    placeholderData: keepPreviousData,
  })
}

/** Nombre con el que se reconoce cada tipo de registro en el buscador. */
const RECORD_LABEL: Record<RelatedType, (r: Record<string, string | null>) => string> = {
  leads: (r) => [r.company, r.name].filter(Boolean).join(' · '),
  accounts: (r) => r.name ?? '',
  contacts: (r) => r.name ?? '',
  opportunities: (r) => r.name ?? '',
  cases: (r) => `${r.number} · ${r.subject}`,
}

/** Búsqueda de registros de cualquier tipo (para el "Relacionado con" de una tarea). */
export function useRecordOptions(type: RelatedType | null, search: string) {
  return useQuery({
    queryKey: [type, 'list', 'options', search],
    enabled: !!type,
    queryFn: async () => {
      const params = { search: search || undefined, limit: 20 }
      const { data } = (await api.get<Paginated<Record<string, string | null> & { id: string }>>(`/${type}`, { params })).data
      // Un candidato convertido ya no se trabaja: sus actividades pasaron a la cuenta.
      return data.filter((r) => !(type === 'leads' && r.status === 'converted')).map((r) => ({ id: r.id, name: RECORD_LABEL[type!](r) }))
    },
    placeholderData: (previous, query) => (query?.queryKey[0] === type ? previous : undefined),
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
