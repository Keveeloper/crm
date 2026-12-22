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
    // Le llega un correo para crear su contraseña; invitationSent dice si salió.
    mutationFn: async (input: CreateUserInput) => (await api.post<User & { invitationSent?: boolean }>('/users', input)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}

/** Estado de la contraseña: pendiente de invitación, de restablecimiento o creada. */
export function passwordStatus(user: User): 'invite' | 'reset' | 'set' | null {
  if (user.type !== 'standard') return null
  if (user.passwordSetAt) return 'set'
  return user.lastLoginAt ? 'reset' : 'invite'
}

export function useResendInvite(id: string) {
  return useMutation({ mutationFn: () => api.post(`/users/${id}/invitation`) })
}

/** Solo administradores: envía el enlace y la contraseña actual deja de servir. */
export function useResetPassword(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post(`/users/${id}/password-reset`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['history', 'users', id] })
    },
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
