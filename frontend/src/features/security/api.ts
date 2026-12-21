import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  platformAuthenticatorIsAvailable,
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser'
import { AxiosError } from 'axios'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/auth.store'
import type { LoginResponse, Passkey, PasskeyStep } from '@/types/api'

/** ¿Este equipo guarda passkeys él mismo (Windows Hello, Face ID, Touch ID, bloqueo de Android)? */
export function useLocalPasskey() {
  return useQuery({ queryKey: ['passkeys', 'local'], queryFn: platformAuthenticatorIsAvailable, staleTime: Infinity })
}

/**
 * Pide al navegador que use directamente el PIN, la huella o la cara de este equipo,
 * sin mostrar primero el menú de celular por QR o llave USB.
 */
function onThisDevice(options: PublicKeyCredentialCreationOptionsJSON, local: boolean): PublicKeyCredentialCreationOptionsJSON {
  if (!local) return options
  return {
    ...options,
    authenticatorSelection: { ...options.authenticatorSelection, authenticatorAttachment: 'platform' },
    hints: ['client-device'],
  }
}

export function usePasskeys() {
  return useQuery({
    queryKey: ['passkeys'],
    queryFn: async () => (await api.get<Passkey[]>('/passkeys')).data,
  })
}

/** Agregar otra passkey: el servidor da el reto, el dispositivo lo firma y se guarda. */
export function useAddPasskey() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ name, local }: { name: string; local: boolean }) => {
      const { data } = await api.post<{ challengeId: string; options: PublicKeyCredentialCreationOptionsJSON }>('/passkeys/options')
      const response = await startRegistration({ optionsJSON: onThisDevice(data.options, local) })
      return (await api.post<Passkey>('/passkeys', { challengeId: data.challengeId, name, response })).data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['passkeys'] }),
  })
}

/** Passkeys de un usuario, para el administrador. */
export function useUserPasskeys(userId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['passkeys', 'user', userId],
    enabled,
    queryFn: async () => (await api.get<Passkey[]>(`/passkeys/users/${userId}`)).data,
  })
}

export function useRevokePasskey(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/passkeys/users/${userId}/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['passkeys'] }),
  })
}

/** Segundo paso del login: usar una passkey o, si no tiene, crear la primera. */
export function usePasskeyStep() {
  return useMutation({
    mutationFn: async ({ step, name, local }: { step: PasskeyStep; name: string; local: boolean }) => {
      if (step.mfa === 'passkey') {
        const response = await startAuthentication({ optionsJSON: step.options as PublicKeyCredentialRequestOptionsJSON })
        return (await api.post<LoginResponse>('/auth/login/passkey', { challengeId: step.challengeId, response })).data
      }
      const response = await startRegistration({
        optionsJSON: onThisDevice(step.options as PublicKeyCredentialCreationOptionsJSON, local),
      })
      return (await api.post<LoginResponse>('/auth/login/passkey/enroll', { challengeId: step.challengeId, name, response })).data
    },
    onSuccess: ({ accessToken }) => useAuthStore.getState().setToken(accessToken),
  })
}

/** El usuario cerró la ventana del dispositivo o no eligió nada: el reto sigue sirviendo. */
export const isDeviceError = (error: unknown) => !(error instanceof AxiosError)

/** Mensaje para los errores del dispositivo (los del servidor van con errorMessage). */
export function deviceErrorMessage(error: unknown) {
  const name = error instanceof Error ? error.name : ''
  if (name === 'InvalidStateError') return 'Este dispositivo ya tiene una passkey de tu usuario.'
  if (name === 'SecurityError') return 'Las passkeys solo funcionan en la dirección oficial del CRM.'
  return 'No se completó la verificación en el dispositivo.'
}

export type DeviceOs = 'windows' | 'mac' | 'iphone' | 'android' | 'other'

export function deviceOs(): DeviceOs {
  const ua = navigator.userAgent
  if (/iPhone|iPad/.test(ua)) return 'iphone'
  if (/Android/.test(ua)) return 'android'
  if (/Windows/.test(ua)) return 'windows'
  if (/Mac OS X/.test(ua)) return 'mac'
  return 'other'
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
