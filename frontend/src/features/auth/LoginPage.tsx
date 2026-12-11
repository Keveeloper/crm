import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { FormError, FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorMessage } from '@/lib/api'
import { useLogin } from './api'
import { AuthCard, AuthLayout } from './AuthLayout'

const schema = z.object({
  email: z.email('Ingresa un correo válido'),
  password: z.string().min(1, 'Ingresa tu contraseña'),
})
type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const navigate = useNavigate()
  const login = useLogin()
  const form = useForm<FormValues>({ resolver: zodResolver(schema) })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, { onSuccess: () => navigate('/', { replace: true }) }),
  )

  return (
    <AuthLayout>
      <AuthCard title="Inicia sesión" subtitle="Ingresa con tu correo y contraseña." onSubmit={onSubmit}>
        <FormField label="Correo electrónico" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="tu@empresa.com" {...form.register('email')} />
        </FormField>
        <FormField label="Contraseña" htmlFor="password" error={errors.password?.message}>
          <Input id="password" type="password" autoComplete="current-password" {...form.register('password')} />
        </FormField>
        <FormError message={login.isError ? errorMessage(login.error) : null} />
        <Button type="submit" size="lg" className="w-full" disabled={login.isPending}>
          {login.isPending ? 'Ingresando…' : 'Ingresar'}
        </Button>
        <div className="flex items-center justify-center gap-1 text-[13px] text-muted-foreground">
          ¿No tienes cuenta?
          <Link to="/register" className="font-semibold text-brand hover:underline">
            Crear cuenta
          </Link>
        </div>
      </AuthCard>
    </AuthLayout>
  )
}
