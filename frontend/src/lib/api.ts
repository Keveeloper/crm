import axios, { AxiosError } from 'axios'
import { useAuthStore } from '@/stores/auth.store'

/** Dirección del backend, de VITE_API_URL (ver .env.example). */
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

/** Cliente HTTP del CRM. */
export const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Token vencido o usuario desactivado: cerrar sesión.
    if (error.response?.status === 401 && useAuthStore.getState().token) {
      useAuthStore.getState().logout()
    }
    return Promise.reject(error)
  },
)

/** Mensaje legible de un error de la API. */
export function errorMessage(error: unknown, fallback = 'Ocurrió un error inesperado'): string {
  if (error instanceof AxiosError) {
    const message = (error.response?.data as { message?: string | string[] } | undefined)?.message
    if (Array.isArray(message)) return message.join('. ')
    if (message) return message
    if (!error.response) return 'No hay conexión con el servidor'
  }
  return fallback
}
