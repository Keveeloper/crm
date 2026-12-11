import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth.store'
import type { LoginResponse, Organization, User } from '@/types/api'

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput extends LoginInput {
  organizationName: string
  name: string
}

export function useLogin() {
  return useMutation({
    mutationFn: async (input: LoginInput) =>
      (await api.post<LoginResponse>('/auth/login', input)).data,
    onSuccess: ({ accessToken }) => useAuthStore.getState().setToken(accessToken),
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: async (input: RegisterInput) =>
      (await api.post<LoginResponse>('/auth/register', input)).data,
    onSuccess: ({ accessToken }) => useAuthStore.getState().setToken(accessToken),
  })
}

/** Carga el usuario y la organización de la sesión actual. */
export function useMe() {
  const token = useAuthStore((s) => s.token)
  return useQuery({
    queryKey: ['me', token],
    enabled: !!token,
    queryFn: async () => {
      const { data } = await api.get<{ user: User; organization: Organization }>('/auth/me')
      useAuthStore.getState().setSession(data.user, data.organization)
      return data
    },
  })
}
