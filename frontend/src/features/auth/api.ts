import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth.store'
import type { LoginResponse, Organization, PasskeyStep, PasswordLinkInfo, User } from '@/types/api'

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
      (await api.post<LoginResponse | PasskeyStep>('/auth/login', input)).data,
    // Con passkey obligatoria todavía no hay sesión: la da el segundo paso.
    onSuccess: (data) => 'accessToken' in data && useAuthStore.getState().setToken(data.accessToken),
  })
}

/** A quién pertenece el enlace del correo para crear la contraseña. */
export function usePasswordLink(token: string) {
  return useQuery({
    queryKey: ['password-link', token],
    enabled: !!token,
    retry: false,
    queryFn: async () => (await api.get<PasswordLinkInfo>(`/password-links/${encodeURIComponent(token)}`)).data,
  })
}

export function useSetPassword() {
  return useMutation({
    mutationFn: async (input: { token: string; password: string }) =>
      (await api.post<{ email: string }>('/password-links', input)).data,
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
