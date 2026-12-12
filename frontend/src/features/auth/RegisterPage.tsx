import { zodResolver } from '@hookform/resolvers/zod'
import { ShieldCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { FormError, FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorMessage } from '@/lib/api'
import { useRegister } from './api'
import { AuthCard, AuthLayout } from './AuthLayout'

const schema = z
  .object({
    organizationName: z.string().trim().min(2, 'Mínimo 2 caracteres'),
    name: z.string().trim().min(2, 'Mínimo 2 caracteres'),
    email: z.email('Ingresa un correo válido'),
    password: z.string().min(8, 'Mínimo 8 caracteres'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden' })
type FormValues = z.infer<typeof schema>

/** Crea una empresa nueva en el CRM con su primer usuario administrador. */
export function RegisterPage() {
  const navigate = useNavigate()
  const register = useRegister()
  const form = useForm<FormValues>({ resolver: zodResolver(schema) })
  const { errors } = form.formState

  const onSubmit = form.handleSubmit(({ confirm: _confirm, ...values }) =>
    register.mutate(values, { onSuccess: () => navigate('/', { replace: true }) }),
  )

  return (
    <AuthLayout>
      <AuthCard title="Crea tu cuenta" subtitle="Registra tu empresa para empezar a usar el CRM." onSubmit={onSubmit}>
        <div className="flex gap-2.5 rounded-xl bg-brand-soft p-3 text-[13px] text-brand-dark">
          <ShieldCheck className="mt-px size-[18px] flex-none" />
          <span>Esta cuenta será la administradora de tu empresa, con acceso total.</span>
        </div>
        <FormField label="Empresa" htmlFor="organizationName" error={errors.organizationName?.message}>
          <Input id="organizationName" placeholder="Mi Empresa S.A.S" {...form.register('organizationName')} />
        </FormField>
        <FormField label="Tu nombre" htmlFor="name" error={errors.name?.message}>
          <Input id="name" autoComplete="name" {...form.register('name')} />
        </FormField>
        <FormField label="Correo electrónico" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="tu@empresa.com" {...form.register('email')} />
        </FormField>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Contraseña" htmlFor="password" error={errors.password?.message}>
            <Input id="password" type="password" autoComplete="new-password" {...form.register('password')} />
          </FormField>
          <FormField label="Confirmar" htmlFor="confirm" error={errors.confirm?.message}>
            <Input id="confirm" type="password" autoComplete="new-password" {...form.register('confirm')} />
          </FormField>
        </div>
        <FormError message={register.isError ? errorMessage(register.error) : null} />
        <Button type="submit" size="lg" className="w-full" disabled={register.isPending}>
          {register.isPending ? 'Creando…' : 'Crear cuenta'}
        </Button>
        <div className="flex items-center justify-center gap-1 text-[13px] text-muted-foreground">
          ¿Ya tienes cuenta?
          <Link to="/login" className="font-semibold text-brand hover:underline">
            Inicia sesión
          </Link>
        </div>
      </AuthCard>
    </AuthLayout>
  )
}
