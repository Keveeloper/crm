import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FormError } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { AuthCard, AuthLayout } from '@/features/auth/AuthLayout'
import { errorMessage } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth.store'
import { useApproveConnection, useConnectRequest } from './api'

const PARAMS = ['response_type', 'client_id', 'redirect_uri', 'code_challenge', 'code_challenge_method', 'state', 'resource']
const LOCAL = ['localhost', '127.0.0.1', '[::1]']

const ACCESS = [
  { canWrite: false, label: 'Solo consultar', hint: 'Ve lo mismo que tú. No puede cambiar nada.' },
  {
    canWrite: true,
    label: 'Consultar, crear y editar',
    hint: 'También crea y edita clientes, ventas, cotizaciones, precios, casos, tareas, reuniones, llamadas y notas, hasta donde llegue tu usuario.',
  },
]

/** Un asistente (Claude, ChatGPT, Gemini…) pide permiso para usar el CRM a nombre del usuario. */
export function ConnectPage() {
  const [search] = useSearchParams()
  const request = useMemo(
    () => Object.fromEntries(PARAMS.filter((key) => search.has(key)).map((key) => [key, search.get(key)!])),
    [search],
  )
  const user = useAuthStore((s) => s.user)
  const app = useConnectRequest(request)
  const approve = useApproveConnection()
  const [canWrite, setCanWrite] = useState(false)

  if (app.isPending) return <AuthLayout><Skeleton role="status" aria-label="Cargando" className="h-[480px] w-full max-w-[400px] rounded-2xl" /></AuthLayout>
  if (app.isError)
    return (
      <AuthLayout>
        <AuthCard title="No se puede conectar" subtitle={errorMessage(app.error)} onSubmit={(e) => e.preventDefault()}>
          <Button asChild size="lg" variant="outline">
            <Link to="/">Ir al CRM</Link>
          </Button>
        </AuthCard>
      </AuthLayout>
    )

  const cancel = () => {
    const url = new URL(request.redirect_uri)
    url.searchParams.set('error', 'access_denied')
    if (request.state) url.searchParams.set('state', request.state)
    window.location.assign(url)
  }

  return (
    <AuthLayout>
      <AuthCard
        title={`Conectar ${app.data.name}`}
        subtitle={`Usará el CRM con tu usuario, ${user?.email}. Elige qué puede hacer:`}
        onSubmit={(e) => {
          e.preventDefault()
          approve.mutate({ request, canWrite }, { onSuccess: ({ redirectTo }) => window.location.assign(redirectTo) })
        }}
      >
        <div role="radiogroup" aria-label="Qué puede hacer" className="flex flex-col gap-2.5">
          {ACCESS.map((option) => (
            <label
              key={option.label}
              className={cn(
                'flex cursor-pointer gap-3 rounded-[10px] border p-3.5 text-sm',
                canWrite === option.canWrite ? 'border-brand bg-brand-soft' : 'border-border',
              )}
            >
              <input
                type="radio"
                name="access"
                checked={canWrite === option.canWrite}
                onChange={() => setCanWrite(option.canWrite)}
                className="mt-0.5 size-4 flex-none accent-brand"
              />
              <span>
                <b className="block">{option.label}</b>
                <span className="text-[13px] text-muted-foreground">{option.hint}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="text-[13px] text-muted-foreground">
          En ningún caso puede eliminar. Los datos que consulte se envían a esa aplicación. Al autorizar vuelves a{' '}
          <b>{LOCAL.includes(app.data.host) ? 'un programa en este computador' : app.data.host}</b>. Si no empezaste tú esta conexión, cancela.
        </p>
        <FormError message={approve.isError ? errorMessage(approve.error) : null} />
        <Button type="submit" size="lg" className="w-full" disabled={approve.isPending || approve.isSuccess}>
          {approve.isPending || approve.isSuccess ? 'Conectando…' : 'Autorizar'}
        </Button>
        <Button type="button" size="lg" variant="ghost" className="w-full" onClick={cancel}>
          Cancelar
        </Button>
      </AuthCard>
    </AuthLayout>
  )
}
