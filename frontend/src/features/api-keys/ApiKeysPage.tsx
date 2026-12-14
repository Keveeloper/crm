import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, KeyRound, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { FormError, FormField } from '@/components/FormField'
import { PageHeader, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TableSkeleton } from '@/components/skeletons'
import { api, errorMessage } from '@/lib/api'
import { fmtDate, fmtDateTime } from '@/lib/format'
import type { ApiKey } from '@/types/api'

/** API Keys de integraciones (ej. el SaaS logístico). Solo administradores. */
export function ApiKeysPage() {
  const queryClient = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [revoking, setRevoking] = useState<ApiKey | null>(null)

  const keys = useQuery({
    queryKey: ['api-keys'],
    queryFn: async () => (await api.get<ApiKey[]>('/api-keys')).data,
  })
  const revoke = useMutation({
    mutationFn: async (id: string) => api.delete(`/api-keys/${id}`),
    onSuccess: () => {
      toast.success('API Key revocada')
      setRevoking(null)
      queryClient.invalidateQueries({ queryKey: ['api-keys'] })
    },
    onError: (error) => toast.error(errorMessage(error)),
  })

  return (
    <>
      <PageHeader
        kicker="Administración"
        title="API Keys"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus /> Nueva API Key
          </Button>
        }
      />
      <p className="max-w-3xl text-muted-foreground">
        Cada llave actúa como un <b>usuario de integración</b>: lo que cree o modifique queda en el historial a su nombre.
        Envíala en el header <code className="rounded bg-white px-1">Authorization: Bearer crm_…</code>.
      </p>

      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#FAFBFC]">
              <TableHead className="px-5">Nombre</TableHead>
              <TableHead>Prefijo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Último uso</TableHead>
              <TableHead>Vence</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {keys.isPending && <TableSkeleton columns={Array<undefined>(6).fill(undefined)} rows={3} />}
            {keys.data?.map((k) => (
              <TableRow key={k.id}>
                <TableCell className="px-5 py-3 font-semibold">
                  {k.user ? <Link to={`/users/${k.userId}`} className="hover:underline">{k.name}</Link> : k.name}
                </TableCell>
                <TableCell>
                  <code className="text-[13px]">crm_{k.id}_…</code>
                </TableCell>
                <TableCell>{k.revokedAt ? <Tag color="gray">Revocada</Tag> : <Tag color="green">Activa</Tag>}</TableCell>
                <TableCell className="text-muted-foreground">{fmtDateTime(k.lastUsedAt)}</TableCell>
                <TableCell className="text-muted-foreground">{k.expiresAt ? fmtDate(k.expiresAt) : 'No vence'}</TableCell>
                <TableCell className="text-right">
                  {!k.revokedAt && (
                    <Button variant="destructive" size="sm" onClick={() => setRevoking(k)}>
                      Revocar
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {keys.data?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  Aún no hay API Keys.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <CreateKeyDialog open={createOpen} onOpenChange={setCreateOpen} />

      <Dialog open={!!revoking} onOpenChange={(open) => !open && setRevoking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Revocar «{revoking?.name}»?</DialogTitle>
            <DialogDescription>
              La integración dejará de funcionar de inmediato y su usuario quedará inactivo. No se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRevoking(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-destructive hover:bg-destructive/90"
              disabled={revoke.isPending}
              onClick={() => revoking && revoke.mutate(revoking.id)}
            >
              Revocar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function CreateKeyDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [createdKey, setCreatedKey] = useState<string | null>(null)

  const create = useMutation({
    mutationFn: async () => (await api.post<ApiKey & { key: string }>('/api-keys', { name: name.trim() })).data,
    onSuccess: (data) => {
      setCreatedKey(data.key)
      queryClient.invalidateQueries({ queryKey: ['api-keys'] })
    },
  })

  const close = (value: boolean) => {
    if (!value) {
      setName('')
      setCreatedKey(null)
      create.reset()
    }
    onOpenChange(value)
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-[520px]">
        {createdKey ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <KeyRound className="size-5 text-brand" /> API Key creada
              </DialogTitle>
              <DialogDescription>
                Cópiala ahora y guárdala en un lugar seguro. <b>No se volverá a mostrar.</b>
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 rounded-[10px] border border-input bg-[#FAFBFC] p-3">
              <code className="min-w-0 flex-1 text-[13px] break-all">{createdKey}</code>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigator.clipboard.writeText(createdKey).then(() => toast.success('Copiada'))}
              >
                <Copy /> Copiar
              </Button>
            </div>
            <DialogFooter>
              <Button onClick={() => close(false)}>Listo</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Nueva API Key</DialogTitle>
              <DialogDescription>Se creará también su usuario de integración con permisos de ventas.</DialogDescription>
            </DialogHeader>
            <form
              id="new-key"
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (name.trim().length >= 2) create.mutate()
              }}
            >
              <FormField label="Nombre de la integración" htmlFor="key-name">
                <Input id="key-name" placeholder="SaaS Logístico" value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <FormError message={create.isError ? errorMessage(create.error) : null} />
            </form>
            <DialogFooter>
              <Button variant="ghost" onClick={() => close(false)}>
                Cancelar
              </Button>
              <Button type="submit" form="new-key" disabled={name.trim().length < 2 || create.isPending}>
                Crear
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
