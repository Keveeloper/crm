import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { FormError, FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorMessage } from '@/lib/api'
import { useAuthStore } from '@/stores/auth.store'
import { usePasswordLink, useSetPassword } from './api'
import { AuthLayout } from './AuthLayout'

const schema = z
  .object({
    password: z.string().min(8, 'Mínimo 8 caracteres').max(100, 'Máximo 100 caracteres'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden' })
type FormValues = z.infer<typeof schema>

/** Llega desde el correo (invitación o restablecimiento): crea la contraseña y luego inicia sesión. */
export function SetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const link = usePasswordLink(token)
  const setPassword = useSetPassword()
  const navigate = useNavigate()
  const form = useForm<FormValues>({ resolver: zodResolver(schema) })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit(({ password }) =>
    setPassword.mutate(
      { token, password },
      {
        onSuccess: ({ email }) => {
          // Si había otra sesión abierta en este navegador, se cierra para entrar con la nueva cuenta.
          useAuthStore.getState().logout()
          navigate('/login', { replace: true, state: { email, notice: 'Contraseña creada. Ya puedes ingresar.' } })
        },
      },
    ),
  )

  if (!token || link.isError)
    return (
      <AuthLayout>
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-7">
          <h2 className="text-[26px] font-bold tracking-[-0.02em]">Enlace no válido</h2>
          <p className="text-muted-foreground">
            {token ? errorMessage(link.error) : 'Abre el enlace completo que te llegó por correo.'}
          </p>
          <Link to="/login" className="font-semibold text-brand hover:underline">
            Ir a iniciar sesión
          </Link>
        </div>
      </AuthLayout>
    )

  const info = link.data
  const invite = info?.purpose === 'invite'
  return (
    <AuthLayout>
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-7 shadow-[0_1px_2px_rgba(16,24,40,.04)]"
      >
        <div>
          <h2 className="text-[26px] font-bold tracking-[-0.02em]">{invite ? 'Crea tu contraseña' : 'Crea una nueva contraseña'}</h2>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {link.isPending
              ? 'Revisando el enlace…'
              : invite
                ? `Hola, ${info!.name}. Te invitaron al CRM de ${info!.organization}. Crea tu contraseña para entrar.`
                : `Hola, ${info!.name}. Tu administrador restableció tu contraseña del CRM de ${info!.organization}.`}
          </p>
        </div>
        {info && (
          <FormField label="Correo electrónico" htmlFor="sp-email">
            <Input id="sp-email" value={info.email} readOnly disabled autoComplete="username" />
          </FormField>
        )}
        <FormField label="Contraseña" htmlFor="sp-password" error={errors.password?.message}>
          <Input id="sp-password" type="password" autoComplete="new-password" {...form.register('password')} />
        </FormField>
        <FormField label="Repite la contraseña" htmlFor="sp-confirm" error={errors.confirm?.message}>
          <Input id="sp-confirm" type="password" autoComplete="new-password" {...form.register('confirm')} />
        </FormField>
        <p className="-mt-1 text-xs text-muted-foreground">Mínimo 8 caracteres.</p>
        <FormError message={setPassword.isError ? errorMessage(setPassword.error) : null} />
        <Button type="submit" size="lg" className="w-full" disabled={!info || setPassword.isPending}>
          {setPassword.isPending ? 'Guardando…' : 'Guardar contraseña'}
        </Button>
      </form>
    </AuthLayout>
  )
}
