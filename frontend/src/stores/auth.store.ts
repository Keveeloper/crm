import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Action, AppModuleKey, Organization, User } from '@/types/api'

interface AuthState {
  token: string | null
  user: User | null
  organization: Organization | null
  setToken: (token: string) => void
  setSession: (user: User, organization: Organization) => void
  logout: () => void
}

/** Sesión del usuario. Solo el token se guarda en localStorage; el usuario se recarga con /auth/me. */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      organization: null,
      setToken: (token) => set({ token }),
      setSession: (user, organization) => set({ user, organization }),
      logout: () => set({ token: null, user: null, organization: null }),
    }),
    { name: 'crm-auth', partialize: (state) => ({ token: state.token }) },
  ),
)

/** ¿El usuario actual puede hacer `action` en `module`? */
export function useCan(module: AppModuleKey, action: Action = 'view') {
  const user = useAuthStore((s) => s.user)
  if (!user) return false
  return user.role === 'admin' || user.permissions?.[module]?.[action] === true
}
