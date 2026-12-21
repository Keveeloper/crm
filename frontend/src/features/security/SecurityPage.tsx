import { useState } from 'react'
import { Fingerprint, Plus } from 'lucide-react'
import { browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { toast } from 'sonner'
import { FormError, FormField } from '@/components/FormField'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ListSkeleton } from '@/components/skeletons'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import { useAuthStore } from '@/stores/auth.store'
import { deviceErrorMessage, deviceName, isDeviceError, useAddPasskey, usePasskeys } from './api'

/** Mis passkeys: con cuáles dispositivos confirmo el ingreso. */
export function SecurityPage() {
  const required = useAuthStore((s) => s.user?.passkeyRequired) ?? false
  const query = usePasskeys()
  const [adding, setAdding] = useState(false)
  const canAdd = required && browserSupportsWebAuthn()

  return (
    <>
      <PageHeader
        kicker="Mi cuenta"
        title="Seguridad"
        actions={
          canAdd && (
            <Button onClick={() => setAdding(true)}>
              <Plus /> Agregar passkey
            </Button>
          )
        }
      />
      <p className="max-w-3xl text-muted-foreground">
        {required
          ? 'Tu usuario tiene verificación en dos pasos: después de la contraseña confirmas con la huella, la cara o el PIN de uno de tus dispositivos. Agrega una passkey en cada dispositivo con el que entras (computador, celular). Si pierdes uno, pide a un administrador que revoque su passkey.'
          : 'La verificación con passkey no está activa en tu usuario. Si la quieres, pídesela a un administrador.'}
      </p>
      {required && !browserSupportsWebAuthn() && <p className="text-destructive">Este navegador no permite usar passkeys. Prueba con uno actualizado.</p>}
      {query.isError && <p className="text-destructive">{errorMessage(query.error)}</p>}
      <Section title="Mis passkeys" aside={required ? <Tag color="green">Obligatoria</Tag> : <Tag color="gray">Desactivada</Tag>} className="max-w-4xl">
        {query.isPending && <ListSkeleton />}
        {query.data?.length === 0 && <p className="px-5 pb-5 text-muted-foreground">No tienes passkeys.</p>}
        <ul>
          {query.data?.map((p) => (
            <li key={p.id} className="flex items-center gap-x-4 border-t border-line px-5 py-3.5">
              <Fingerprint className="size-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <div className="font-semibold break-words">{p.name}</div>
                <div className="text-[13px] text-muted-foreground">
                  Creada el {fmtDateTime(p.createdAt)} · {p.lastUsedAt ? `último uso ${fmtDateTime(p.lastUsedAt)}` : 'sin usar'}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Section>
      {adding && <AddPasskeyDialog onClose={() => setAdding(false)} />}
    </>
  )
}

function AddPasskeyDialog({ onClose }: { onClose: () => void }) {
  const add = useAddPasskey()
  const [name, setName] = useState(deviceName)
  const error = add.isError ? (isDeviceError(add.error) ? deviceErrorMessage(add.error) : errorMessage(add.error)) : null

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    add.mutate(name.trim(), {
      onSuccess: () => {
        toast.success('Passkey agregada')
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
