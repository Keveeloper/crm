import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Fingerprint } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router'
import { z } from 'zod'
import { FormError, FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { deviceErrorMessage, deviceName, isDeviceError, useLocalPasskey, usePasskeyStep } from '@/features/security/api'
import { ConfirmPasskeyHelp, CreatePasskeyHelp } from '@/features/security/PasskeyHelp'
import { errorMessage } from '@/lib/api'
import type { PasskeyStep } from '@/types/api'
import { useLogin } from './api'
import { AuthCard, AuthLayout } from './AuthLayout'

const schema = z.object({
  email: z.email('Ingresa un correo válido'),
  password: z.string().min(1, 'Ingresa tu contraseña'),
})
type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const login = useLogin()
  const [step, setStep] = useState<PasskeyStep | null>(null)
  // Al crear la contraseña desde el correo, llega con el correo ya escrito y un aviso.
  const state = useLocation().state as { email?: string; notice?: string } | null
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: state?.email ?? '' } })
  const { errors } = form.formState

  // Al guardar la sesión, GuestOnly lleva a la página que se quería abrir.
  // Si el usuario tiene passkey obligatoria, falta el segundo paso.
  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, { onSuccess: (data) => 'mfa' in data && setStep(data) }),
  )

  if (step)
    return (
      <AuthLayout>
        <PasskeyStepCard
          key={step.challengeId}
          step={step}
          onRestart={() => {
            setStep(null)
            login.reset()
          }}
        />
      </AuthLayout>
    )

  return (
    <AuthLayout>
      <AuthCard title="Inicia sesión" subtitle="Ingresa con tu correo y contraseña." onSubmit={onSubmit}>
        {state?.notice && !login.isError && (
          <p className="rounded-[10px] bg-success-soft px-3 py-2.5 text-[13px] font-semibold text-success">{state.notice}</p>
        )}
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
        <p className="text-center text-[13px] text-muted-foreground">¿Olvidaste tu contraseña? Pide a un administrador que la restablezca.</p>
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

/** Segundo paso: confirmar con una passkey o crear la primera. */
function PasskeyStepCard({ step, onRestart }: { step: PasskeyStep; onRestart: () => void }) {
  const verify = usePasskeyStep()
  const localQuery = useLocalPasskey()
  const [name, setName] = useState(deviceName)
  const enroll = step.mfa === 'enroll'
  // Sin Windows Hello, Face ID o similar, se explica antes de intentar y el navegador ofrece celular o llave USB.
  const local = localQuery.data === true
  // Si falló en el dispositivo, se puede reintentar. Si falló en el servidor, el reto ya se usó.
  const deviceFailed = verify.isError && isDeviceError(verify.error)
  const serverFailed = verify.isError && !deviceFailed

  const run = (useLocal: boolean) => {
    if (enroll && !name.trim()) return
    verify.mutate({ step, name: name.trim(), local: useLocal })
  }
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (serverFailed) return onRestart()
    run(local)
  }
  const showCreateHelp = enroll && !serverFailed && (deviceFailed || localQuery.data === false)

  return (
    <AuthCard
      title={enroll ? 'Crea tu passkey' : 'Confirma con tu passkey'}
      subtitle={
        enroll
          ? 'Tu administrador activó la verificación con passkey. Créala una vez en este dispositivo y desde ahí, después de la contraseña, solo confirmas con la huella, la cara o el PIN.'
          : 'Usa la huella, la cara o el PIN de tu dispositivo para terminar de ingresar.'
      }
      onSubmit={onSubmit}
    >
      {enroll && !serverFailed && (
        <FormField label="Nombre del dispositivo" htmlFor="passkey-name">
          <Input id="passkey-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Ej. Portátil de la oficina" />
        </FormField>
      )}
      <FormError message={deviceFailed ? deviceErrorMessage(verify.error) : serverFailed ? errorMessage(verify.error) : null} />
      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={verify.isPending || localQuery.isPending || (enroll && !name.trim())}
      >
        {!serverFailed && <Fingerprint />}
        {verify.isPending
          ? 'Esperando al dispositivo…'
          : serverFailed
            ? 'Volver a ingresar'
            : deviceFailed
              ? 'Intentar de nuevo'
              : enroll
                ? 'Crear passkey'
                : 'Verificar con passkey'}
      </Button>
      {showCreateHelp && (
        <CreatePasskeyHelp onUseOther={local ? () => run(false) : undefined} disabled={verify.isPending || !name.trim()} />
      )}
      {!enroll && deviceFailed && <ConfirmPasskeyHelp />}
      {!serverFailed && (
        <Button type="button" variant="ghost" className="w-full" onClick={onRestart}>
          Volver
        </Button>
      )}
      {!enroll && !deviceFailed && (
        <p className="text-center text-[13px] text-muted-foreground">¿Perdiste tu dispositivo? Pide a un administrador que revoque su passkey.</p>
      )}
    </AuthCard>
  )
}
