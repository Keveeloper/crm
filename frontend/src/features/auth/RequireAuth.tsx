import { Navigate, Outlet, useLocation } from 'react-router'
import type { ReactNode } from 'react'
import { useAuthStore, useCan } from '@/stores/auth.store'
import type { AppModuleKey } from '@/types/api'
import { useMe } from './api'

/** Protege las rutas privadas: sin token → /login; con token, espera a cargar el usuario. */
export function RequireAuth() {
  const token = useAuthStore((s) => s.token)
  const me = useMe()
  const { pathname, search } = useLocation()

  if (!token) return <Navigate to="/login" replace state={{ from: pathname + search }} />
  if (me.isPending) {
    return <div className="grid min-h-screen place-items-center text-muted-foreground">Cargando…</div>
  }
  // Un 401 ya cerró la sesión (interceptor de axios); aquí solo llegan errores de red o del servidor.
  if (me.isError) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          No se pudo conectar con el servidor.
          <button className="font-semibold text-brand hover:underline" onClick={() => me.refetch()}>
            Reintentar
          </button>
        </div>
      </div>
    )
  }
  return <Outlet />
}

/** Rutas públicas (login/registro): si ya hay sesión, ir a donde iba o al inicio. */
export function GuestOnly() {
  const token = useAuthStore((s) => s.token)
  const from = (useLocation().state as { from?: string } | null)?.from
  return token ? <Navigate to={from ?? '/'} replace /> : <Outlet />
}

/** Muestra la página solo si el usuario puede ver el módulo. */
export function Guard({ module, children }: { module: AppModuleKey; children: ReactNode }) {
  return useCan(module, 'view') ? children : <Navigate to="/" replace />
}

/** Solo administradores. */
export function AdminOnly({ children }: { children: ReactNode }) {
  return useAuthStore((s) => s.user?.role) === 'admin' ? children : <Navigate to="/" replace />
}
