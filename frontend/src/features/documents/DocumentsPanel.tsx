import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, CircleDashed, CircleX, Clock, ExternalLink, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { FormError, FormField } from '@/components/FormField'
import { Section, Tag } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api, errorMessage } from '@/lib/api'
import { DOCUMENT_STATUS_LABELS, DOCUMENT_TYPE_LABELS, optionsOf, statusColor } from '@/lib/labels'
import type { CrmDocument, DocumentStatus, DocumentType } from '@/types/api'
import { useDocuments } from './api'

const CHECK_ICONS = { approved: CheckCircle2, pending: Clock, rejected: CircleX, missing: CircleDashed }
const CHECK_COLORS = { approved: 'text-success', pending: 'text-warning', rejected: 'text-destructive', missing: 'text-[#9CA3AF]' }


/** Lista relacionada "Documentos": enlaces de Drive + checklist de documentos obligatorios. */
export function DocumentsPanel({
  parentType,
  parentId,
  canEdit,
  driveFolderUrl,
}: {
  parentType: 'leads' | 'accounts'
  parentId: string
  canEdit: boolean
  driveFolderUrl?: string | null
}) {
  const queryClient = useQueryClient()
  const docs = useDocuments(parentType, parentId)
  const [adding, setAdding] = useState<DocumentType | null>(null)
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['documents'] })

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: DocumentStatus }) => api.patch(`/documents/${id}`, { status }),
    onSuccess: refresh,
    onError: (e) => toast.error(errorMessage(e)),
  })
  const remove = useMutation({
    mutationFn: async (id: string) => api.delete(`/documents/${id}`),
    onSuccess: refresh,
  })

  return (
    <Section
      title="Documentos"
      aside={
        <div className="flex items-center gap-2">
          {driveFolderUrl && (
            <a href={driveFolderUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">
              Carpeta en Drive <ExternalLink className="size-3.5" />
            </a>
          )}
          {canEdit && (
            <Button size="sm" variant="outline" onClick={() => setAdding('other')}>
              <Plus /> Agregar
            </Button>
          )}
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-2 px-5 pb-4 sm:grid-cols-3">
        {docs.isLoading && [1, 2, 3].map((i) => <Skeleton key={i} className="h-[58px] rounded-xl" />)}
        {docs.data?.checklist.map((item) => {
          const Icon = CHECK_ICONS[item.status]
          return (
            <button
              key={item.type}
              type="button"
              disabled={!canEdit || item.status !== 'missing'}
              onClick={() => setAdding(item.type)}
              className="flex items-center gap-2 rounded-xl border border-border bg-[#FAFBFC] px-3 py-2.5 text-left enabled:hover:border-brand"
            >
              <Icon className={`size-5 flex-none ${CHECK_COLORS[item.status]}`} />
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold">{DOCUMENT_TYPE_LABELS[item.type]}</span>
                <span className="text-xs text-muted-foreground">
                  {item.status === 'missing' && canEdit ? 'Falta · agregar' : DOCUMENT_STATUS_LABELS[item.status]}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <ul>
        {docs.data?.documents.map((d: CrmDocument) => (
          <li key={d.id} className="group flex flex-wrap items-center gap-3 border-t border-[#F0F1F4] px-5 py-3">
            <div className="min-w-0 flex-1">
              <a href={d.url} target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">
                {d.name}
              </a>
              <div className="text-xs text-muted-foreground">{DOCUMENT_TYPE_LABELS[d.type]}</div>
            </div>
            {canEdit ? (
              <Select value={d.status} onValueChange={(status) => setStatus.mutate({ id: d.id, status: status as DocumentStatus })}>
                <SelectTrigger size="sm" className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(['pending', 'approved', 'rejected'] as const).map((s) => (
                    <SelectItem key={s} value={s}>
                      {DOCUMENT_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Tag color={statusColor(d.status)}>{DOCUMENT_STATUS_LABELS[d.status]}</Tag>
            )}
            {canEdit && (
              <button
                type="button"
                aria-label="Eliminar documento"
                onClick={() => remove.mutate(d.id)}
                className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {adding && (
        <AddDocumentDialog
          parentType={parentType}
          parentId={parentId}
          defaultType={adding}
          onClose={() => {
            setAdding(null)
            refresh()
          }}
        />
      )}
    </Section>
  )
}

function AddDocumentDialog({
  parentType,
  parentId,
  defaultType,
  onClose,
}: {
  parentType: 'leads' | 'accounts'
  parentId: string
  defaultType: DocumentType
  onClose: () => void
}) {
  const [type, setType] = useState<DocumentType>(defaultType)
  const [name, setName] = useState(defaultType === 'other' ? '' : DOCUMENT_TYPE_LABELS[defaultType])
  const [url, setUrl] = useState('')
  const [status, setStatus] = useState<DocumentStatus>('pending')
  const create = useMutation({
    mutationFn: async () => api.post('/documents', { parentType, parentId, type, name: name.trim(), url: url.trim(), status }),
    onSuccess: () => {
      toast.success('Documento agregado')
      onClose()
    },
  })

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Agregar documento</DialogTitle>
          <DialogDescription>Pega el enlace del archivo en Google Drive.</DialogDescription>
        </DialogHeader>
        <form
          id="doc-form"
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            create.mutate()
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Tipo">
              <Select
                value={type}
                onValueChange={(v) => {
                  setType(v as DocumentType)
                  if (!name || Object.values(DOCUMENT_TYPE_LABELS).includes(name)) {
                    setName(v === 'other' ? '' : DOCUMENT_TYPE_LABELS[v as DocumentType])
                  }
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {optionsOf(DOCUMENT_TYPE_LABELS).map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Estado">
              <Select value={status} onValueChange={(v) => setStatus(v as DocumentStatus)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(['pending', 'approved', 'rejected'] as const).map((s) => (
                    <SelectItem key={s} value={s}>
                      {DOCUMENT_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>
          <FormField label="Nombre" htmlFor="doc-name">
            <Input id="doc-name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="Enlace de Drive" htmlFor="doc-url">
            <Input id="doc-url" type="url" placeholder="https://drive.google.com/…" value={url} onChange={(e) => setUrl(e.target.value)} />
          </FormField>
          <FormError message={create.isError ? errorMessage(create.error) : null} />
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="doc-form" disabled={!name.trim() || !url.trim() || create.isPending}>
            Agregar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
