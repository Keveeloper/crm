import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Paginated, Permissions, Role, User } from '@/types/api'

export interface UsersQuery {
  page: number
  search?: string
}

export interface CreateUserInput {
  name: string
  email: string
  password: string
  role: Role
}

export type UpdateUserInput = Partial<{
  name: string
  email: string
  role: Role
  permissions: Permissions
  isActive: boolean
  passkeyRequired: boolean
}>

export function useUsers(query: UsersQuery) {
  return useQuery({
    queryKey: ['users', query],
    queryFn: async () => (await api.get<Paginated<User>>('/users', { params: { ...query, limit: 25 } })).data,
    placeholderData: keepPreviousData,
  })
}

export function useUser(id: string) {
  return useQuery({
    queryKey: ['users', id],
    queryFn: async () => (await api.get<User>(`/users/${id}`)).data,
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateUserInput) => (await api.post<User>('/users', input)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useUpdateUser(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: UpdateUserInput) => (await api.patch<User>(`/users/${id}`, input)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['history', 'users', id] })
      queryClient.invalidateQueries({ queryKey: ['me'] })
    },
  })
}
