import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Activity, ActivityType, RelatedType } from '@/types/api'

/** Módulo donde se abre cada tipo de actividad. */
export const ACTIVITY_MODULES = { task: 'tasks', meeting: 'calendar', call: 'calls', note: 'notes' } as const

export interface ActivityInput {
  type?: ActivityType
  subject?: string
  description?: string | null
  dueAt?: string | null
  endAt?: string | null
  assignedToId?: string | null
  relatedType?: RelatedType
  relatedId?: string
  completed?: boolean
}

export function useActivities(relatedType: RelatedType, relatedId: string) {
  return useQuery({
    queryKey: ['activities', relatedType, relatedId],
    queryFn: async () => (await api.get<Activity[]>('/activities', { params: { relatedType, relatedId } })).data,
  })
}

export function useMyActivities() {
  return useQuery({
    queryKey: ['activities', 'mine'],
    queryFn: async () => (await api.get<Activity[]>('/activities/mine')).data,
  })
}

/** Crear, actualizar y borrar refrescan todas las listas de actividades y el módulo de cada tipo. */
export function useActivityMutations() {
  const queryClient = useQueryClient()
  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['activities'] })
    for (const module of Object.values(ACTIVITY_MODULES)) {
      queryClient.invalidateQueries({ queryKey: [module] })
      queryClient.invalidateQueries({ queryKey: ['history', module] })
    }
  }
  return {
    create: useMutation({
      mutationFn: async (input: ActivityInput) => (await api.post<Activity>('/activities', input)).data,
      onSuccess,
    }),
    update: useMutation({
      mutationFn: async ({ id, ...input }: ActivityInput & { id: string }) =>
        (await api.patch<Activity>(`/activities/${id}`, input)).data,
      onSuccess,
    }),
    remove: useMutation({
      mutationFn: async (id: string) => api.delete(`/activities/${id}`),
      onSuccess,
    }),
  }
}
