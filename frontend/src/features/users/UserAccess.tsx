import { useState } from 'react'
import { Mail } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import { useAuthStore, useCan } from '@/stores/auth.store'
import type { User } from '@/types/api'
import { passwordStatus, useResendInvite, useResetPassword } from './api'

/** Contraseña: invitación pendiente, restablecimiento pendiente o creada. Restablecer es solo de administradores. */
export function UserAccess({ user, isMe }: { user: User; isMe: boolean }) {
  const isAdmin = useAuthStore((s) => s.user?.role === 'admin')
  const canEdit = useCan('users', 'edit')
  const resend = useResendInvite(user.id)
  const reset = useResetPassword(user.id)
  const [confirm, setConfirm] = useState(false)
  const status = passwordStatus(user)

  const onError = (e: unknown) => toast.error(errorMessage(e))
  const sendInvite = () =>
    resend.mutate(undefined, { onSuccess: () => toast.success('Invitación enviada', { description: user.email }), onError })
  const sendReset = () =>
    reset.mutate(undefined, {
      onSuccess: () => {
        toast.success('Enviamos el correo para restablecer la contraseña', { description: user.email })
        setConfirm(false)
      },
      onError,
    })

  return (
    <Section
      title="Acceso"
      aside={
        status === 'set' ? (
          <Tag color="green">Contraseña creada</Tag>
        ) : (
          <Tag color="orange">{status === 'invite' ? 'Invitación pendiente' : 'Contraseña pendiente'}</Tag>
        )
      }
    >
      <div className="flex flex-col gap-3 px-5 pb-5 text-sm">
        <p className="text-muted-foreground">
          {status === 'invite' &&
            `Le enviamos un correo a ${user.email} para crear su contraseña. El enlace vence en 3 días: si se venció o no le llegó, reenvíalo.`}
          {status === 'reset' &&
            `Se restableció su contraseña. Le enviamos un correo a ${user.email} para crear una nueva (el enlace vence en 24 horas).`}
          {status === 'set' &&
            `Creó su contraseña el ${fmtDateTime(user.passwordSetAt)}. Si la olvida, un administrador puede restablecerla: le llegará un correo para crear una nueva.`}
        </p>
        {!user.isActive && <p className="text-muted-foreground">El usuario está inactivo: actívalo para enviarle correos.</p>}
        {user.isActive && (
          <div className="flex flex-wrap gap-2">
            {status === 'invite' && canEdit && (
              <Button variant="outline" disabled={resend.isPending} onClick={sendInvite}>
                <Mail /> {resend.isPending ? 'Enviando…' : 'Reenviar invitación'}
              </Button>
            )}
            {status === 'reset' && isAdmin && (
              <Button variant="outline" disabled={reset.isPending} onClick={sendReset}>
                <Mail /> {reset.isPending ? 'Enviando…' : 'Reenviar correo'}
              </Button>
            )}
            {status === 'set' && isAdmin && (
              <Button variant="outline" onClick={() => setConfirm(true)}>
                Restablecer contraseña
              </Button>
            )}
          </div>
        )}
      </div>
      {confirm && (
        <ConfirmDialog
          open
          onOpenChange={() => setConfirm(false)}
          title={isMe ? 'Restablecer tu contraseña' : 'Restablecer contraseña'}
          confirmLabel="Restablecer"
          description={
            isMe
              ? `Te enviaremos a ${user.email} un enlace para crear una nueva. Tu contraseña actual dejará de servir: para volver a entrar tendrás que crearla desde el correo.`
              : `Le enviaremos a ${user.email} un enlace para crear una nueva. Su contraseña actual dejará de servir desde ya.`
          }
          pending={reset.isPending}
          onConfirm={sendReset}
        />
      )}
    </Section>
  )
}
