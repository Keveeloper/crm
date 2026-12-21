import { useState } from 'react'
import { Fingerprint } from 'lucide-react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { ListSkeleton } from '@/components/skeletons'
import { useRevokePasskey, useUserPasskeys } from '@/features/security/api'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import type { Passkey, User } from '@/types/api'
import { useUpdateUser } from './api'

type Confirm = { kind: 'on' | 'off' } | { kind: 'revoke'; passkey: Passkey }

/** Passkey como segundo paso del login (MFA). Solo la ve y la cambia un administrador. */
export function UserPasskeys({ user, isMe }: { user: User; isMe: boolean }) {
  const update = useUpdateUser(user.id)
  const passkeys = useUserPasskeys(user.id, user.passkeyRequired)
  const revoke = useRevokePasskey(user.id)
  const [confirm, setConfirm] = useState<Confirm | null>(null)

  const setRequired = (passkeyRequired: boolean) =>
    update.mutate(
      { passkeyRequired },
      {
        onSuccess: () => {
          toast.success(passkeyRequired ? 'Passkey activada' : 'Passkey desactivada')
          setConfirm(null)
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    )

  const dialog = confirm && {
    on: {
      title: 'Activar passkey en tu usuario',
      label: 'Activar',
      text: 'Después de la contraseña te pedirá la huella, la cara o el PIN, y la primera vez crearás tu passkey. Agrega una en cada dispositivo que uses. Si pierdes todos tus dispositivos, otro administrador puede revocarlas; si no hay otro, tendrás que contactar al soporte del CRM.',
      run: () => setRequired(true),
    },
    off: {
      title: 'Desactivar passkey',
      label: 'Desactivar',
      text: `${user.name} volverá a entrar solo con la contraseña. Sus passkeys se conservan por si la vuelves a activar.`,
      run: () => setRequired(false),
    },
    revoke: {
      title: 'Revocar passkey',
      label: 'Revocar',
      text:
        confirm.kind === 'revoke'
          ? `"${confirm.passkey.name}" ya no servirá para entrar. ${(passkeys.data?.length ?? 0) <= 1 ? `Como no le quedan otras, la próxima vez que ${user.name} ingrese creará una nueva.` : ''}`
          : '',
      run: () =>
        confirm.kind === 'revoke' &&
        revoke.mutate(confirm.passkey.id, {
          onSuccess: () => {
            toast.success('Passkey revocada')
            setConfirm(null)
          },
          onError: (e) => toast.error(errorMessage(e)),
        }),
    },
  }[confirm.kind]

  return (
    <Section
      title="Passkey"
      aside={user.passkeyRequired ? <Tag color="green">Obligatoria</Tag> : <Tag color="gray">Desactivada</Tag>}
    >
      <div className="flex flex-col gap-3 px-5 pb-5 text-sm">
        <p className="text-muted-foreground">
          {user.passkeyRequired
            ? 'Después de la contraseña debe confirmar con la huella, la cara o el PIN de uno de sus dispositivos.'
            : 'Verificación en dos pasos: al activarla, después de la contraseña pedirá la huella, la cara o el PIN. La primera vez que ingrese creará su passkey.'}
        </p>
        {user.passkeyRequired && passkeys.isPending && <ListSkeleton />}
        {user.passkeyRequired && passkeys.data?.length === 0 && (
          <p className="rounded-[10px] bg-subtle px-3 py-2.5">Todavía no tiene passkeys: creará la primera la próxima vez que ingrese.</p>
        )}
        {!!passkeys.data?.length && (
          <ul className="-mx-5">
            {passkeys.data.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-5 py-3">
                <Fingerprint className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold break-words">{p.name}</div>
                  <div className="text-[13px] text-muted-foreground">
                    Creada el {fmtDateTime(p.createdAt)} · {p.lastUsedAt ? `último uso ${fmtDateTime(p.lastUsedAt)}` : 'sin usar'}
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="ml-auto text-destructive" onClick={() => setConfirm({ kind: 'revoke', passkey: p })}>
                  Revocar
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div>
          {user.passkeyRequired ? (
            <Button variant="outline" disabled={update.isPending} onClick={() => setConfirm({ kind: 'off' })}>
              Desactivar passkey
            </Button>
          ) : (
            <Button disabled={update.isPending} onClick={() => (isMe ? setConfirm({ kind: 'on' }) : setRequired(true))}>
              <Fingerprint /> Activar passkey
            </Button>
          )}
        </div>
      </div>
      {dialog && (
        <ConfirmDialog
          open
          onOpenChange={() => setConfirm(null)}
          title={dialog.title}
          confirmLabel={dialog.label}
          description={dialog.text}
          pending={update.isPending || revoke.isPending}
          onConfirm={dialog.run}
        />
      )}
    </Section>
  )
}
