import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { startAuthentication, startRegistration, type PublicKeyCredentialCreationOptionsJSON, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth.store'
import type { LoginResponse, Passkey } from '@/types/api'

interface Challenge<T> {
  challengeId: string
  options: T
}

export function usePasskeys() {
  return useQuery({
    queryKey: ['passkeys'],
    queryFn: async () => (await api.get<Passkey[]>('/passkeys')).data,
  })
}

/** Pide el reto, el dispositivo lo firma (huella, cara o PIN) y se guarda la passkey. */
export function useAddPasskey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const { data } = await api.post<Challenge<PublicKeyCredentialCreationOptionsJSON>>('/passkeys/register/options')
      const response = await startRegistration({ optionsJSON: data.options })
      return (await api.post<Passkey>('/passkeys/register', { challengeId: data.challengeId, name, response })).data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['passkeys'] }),
  })
}

export function useRemovePasskey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/passkeys/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['passkeys'] }),
  })
}

/** Entrar sin contraseña: el dispositivo muestra las passkeys que tiene para este sitio. */
export function usePasskeyLogin() {
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<Challenge<PublicKeyCredentialRequestOptionsJSON>>('/passkeys/login/options')
      const response = await startAuthentication({ optionsJSON: data.options })
      return (await api.post<LoginResponse>('/passkeys/login', { challengeId: data.challengeId, response })).data
    },
    onSuccess: ({ accessToken }) => useAuthStore.getState().setToken(accessToken),
  })
}

/** El usuario cerró la ventana del dispositivo: no es un error que haya que mostrar. */
export const isCancelled = (error: unknown) =>
  error instanceof Error && (error.name === 'NotAllowedError' || error.name === 'AbortError')

/** Mensaje para errores del dispositivo; los del servidor van con errorMessage. */
export function passkeyError(error: unknown, fallback: (e: unknown) => string) {
  if (error instanceof Error && error.name === 'InvalidStateError') return 'Este dispositivo ya tiene una passkey de tu usuario.'
  if (error instanceof Error && error.name === 'SecurityError') return 'Las passkeys solo funcionan en la dirección oficial del CRM.'
  return fallback(error)
}

/** Nombre sugerido según el dispositivo, ej. "iPhone". */
export function deviceName() {
  const ua = navigator.userAgent
  if (/iPhone/.test(ua)) return 'iPhone'
  if (/iPad/.test(ua)) return 'iPad'
  if (/Android/.test(ua)) return 'Celular Android'
  if (/Mac OS X/.test(ua)) return 'Mac'
  if (/Windows/.test(ua)) return 'Computador Windows'
  return 'Mi dispositivo'
}
