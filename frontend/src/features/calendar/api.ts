import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { CalendarItem, CalendarShares } from '@/types/api'

export interface DateRange {
  from: string
  to: string
}

/** Eventos y tareas del rango visible, míos y de los calendarios que me comparten. */
export function useCalendarRange(range: DateRange | null) {
  return useQuery({
    queryKey: ['calendar', 'range', range],
    enabled: !!range,
    queryFn: async () => (await api.get<CalendarItem[]>('/calendar', { params: range })).data,
    placeholderData: keepPreviousData,
  })
}

export function useCalendarShares() {
  return useQuery({
    queryKey: ['calendar', 'shares'],
    queryFn: async () => (await api.get<CalendarShares>('/calendar/shares')).data,
  })
}

export function useShareCalendar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (userIds: string[]) => (await api.put<CalendarShares>('/calendar/shares', { userIds })).data,
    onSuccess: (shares) => queryClient.setQueryData(['calendar', 'shares'], shares),
  })
}
