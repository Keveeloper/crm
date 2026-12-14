import { useMemo } from 'react'
import { Check, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { FormError } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { AuthCard, AuthLayout } from '@/features/auth/AuthLayout'
import { errorMessage } from '@/lib/api'
import { useAuthStore } from '@/stores/auth.store'
import { useApproveConnection, useConnectRequest } from './api'

const PARAMS = ['response_type', 'client_id', 'redirect_uri', 'code_challenge', 'code_challenge_method', 'state', 'resource']
const LOCAL = ['localhost', '127.0.0.1', '[::1]']

/** Una aplicación (Claude) pide permiso para consultar el CRM a nombre del usuario. */
export function ConnectPage() {
  const [search] = useSearchParams()
  const request = useMemo(
    () => Object.fromEntries(PARAMS.filter((key) => search.has(key)).map((key) => [key, search.get(key)!])),
    [search],
  )
  const user = useAuthStore((s) => s.user)
  const app = useConnectRequest(request)
  const approve = useApproveConnection()

  if (app.isPending) return <AuthLayout>Cargando…</AuthLayout>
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
        subtitle={`Quiere consultar el CRM con tu usuario, ${user?.email}.`}
        onSubmit={(e) => {
          e.preventDefault()
          approve.mutate(request, { onSuccess: ({ redirectTo }) => window.location.assign(redirectTo) })
        }}
      >
        <ul className="flex flex-col gap-2.5 text-sm">
          <li className="flex gap-2.5">
            <Check className="mt-0.5 size-4 flex-none text-success" /> Podrá ver lo mismo que tú: cuentas, oportunidades, cotizaciones, tareas y casos.
          </li>
          <li className="flex gap-2.5">
            <X className="mt-0.5 size-4 flex-none text-destructive" /> No podrá crear, cambiar ni eliminar nada.
          </li>
        </ul>
        <p className="text-[13px] text-muted-foreground">
          Los datos que consulte se envían a esa aplicación. Al autorizar vuelves a{' '}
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
