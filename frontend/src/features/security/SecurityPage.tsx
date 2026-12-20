import { useState } from 'react'
import { Fingerprint, Plus } from 'lucide-react'
import { browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FormError, FormField } from '@/components/FormField'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ListSkeleton } from '@/components/skeletons'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import type { Passkey } from '@/types/api'
import { deviceName, isCancelled, passkeyError, useAddPasskey, usePasskeys, useRemovePasskey } from './api'

/** Passkeys del usuario: entrar con huella, cara o PIN en vez de contraseña. */
export function SecurityPage() {
  const query = usePasskeys()
  const remove = useRemovePasskey()
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<Passkey | null>(null)
  const supported = browserSupportsWebAuthn()

  return (
    <>
      <PageHeader
        kicker="Mi cuenta"
        title="Seguridad"
        actions={
          supported && (
            <Button onClick={() => setAdding(true)}>
              <Plus /> Agregar passkey
            </Button>
          )
        }
      />
      <p className="max-w-3xl text-muted-foreground">
        Con una passkey entras con la huella, la cara o el PIN de tu celular o computador, sin escribir la contraseña. Es más segura: no se puede adivinar ni sirve en páginas falsas. Tu contraseña sigue funcionando por si no tienes el dispositivo a mano.
      </p>
      {!supported && <p className="text-destructive">Este navegador no permite usar passkeys. Prueba con uno actualizado.</p>}
      {query.isError && <p className="text-destructive">{errorMessage(query.error)}</p>}
      <Section title="Mis passkeys" className="max-w-4xl">
        {query.isPending && <ListSkeleton />}
        {query.data?.length === 0 && (
          <p className="px-5 pb-5 text-muted-foreground">Todavía no tienes passkeys. Agrega una en cada dispositivo con el que entras.</p>
        )}
        <ul>
          {query.data?.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-5 py-3.5">
              <Fingerprint className="size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 font-semibold break-words">
                  {p.name}
                  {p.backedUp && <Tag color="green">Sincronizada</Tag>}
                </div>
                <div className="text-[13px] text-muted-foreground">
                  Creada el {fmtDateTime(p.createdAt)} · {p.lastUsedAt ? `último uso ${fmtDateTime(p.lastUsedAt)}` : 'sin usar'}
                </div>
              </div>
              <Button variant="ghost" size="sm" className="ml-auto text-destructive" onClick={() => setRemoving(p)}>
                Quitar
              </Button>
            </li>
          ))}
        </ul>
      </Section>
      {adding && <AddPasskeyDialog onClose={() => setAdding(false)} />}
      {removing && (
        <ConfirmDialog
          open
          onOpenChange={() => setRemoving(null)}
          title="Quitar passkey"
          confirmLabel="Quitar"
          description={`"${removing.name}" ya no servirá para entrar al CRM. Si perdiste ese dispositivo, quítala. Para borrarla del todo, elimínala también en el administrador de contraseñas del dispositivo.`}
          pending={remove.isPending}
          onConfirm={() =>
            remove.mutate(removing.id, {
              onSuccess: () => {
                toast.success('Passkey quitada')
                setRemoving(null)
              },
              onError: (e) => toast.error(errorMessage(e)),
            })
          }
        />
      )}
    </>
  )
}

function AddPasskeyDialog({ onClose }: { onClose: () => void }) {
  const add = useAddPasskey()
  const [name, setName] = useState(deviceName)
  const error = add.isError && !isCancelled(add.error) ? passkeyError(add.error, errorMessage) : null

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    add.mutate(name.trim(), {
      onSuccess: () => {
        toast.success('Passkey agregada. La próxima vez entra con "Entrar con passkey".')
        onClose()
      },
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>Agregar passkey</DialogTitle>
            <DialogDescription>Ponle un nombre para reconocerla. Luego tu dispositivo te pedirá la huella, la cara o el PIN.</DialogDescription>
          </DialogHeader>
          <FormField label="Nombre" htmlFor="passkey-name">
            <Input id="passkey-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Ej. iPhone de Ana" />
          </FormField>
          <FormError message={error} />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={add.isPending || !name.trim()}>
              {add.isPending ? 'Esperando al dispositivo…' : 'Continuar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
