import { useState } from 'react'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { FormField } from '@/components/FormField'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { RecordDetails } from '@/components/records/RecordDetails'
import { formValuesOf } from '@/components/records/fields'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { StatusPath } from '@/components/records/StatusPath'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DetailSkeleton } from '@/components/skeletons'
import { ActivitiesPanel } from '@/features/activities/ActivitiesPanel'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import { CASE_PRIORITY_LABELS, CASE_STATUS_LABELS, statusColor } from '@/lib/labels'
import { useCan } from '@/stores/auth.store'
import type { CaseStatus, SupportCase } from '@/types/api'
import { CASE_PATH, CASE_SECTIONS, PRIORITY_COLORS, casesApi } from './config'

export function CaseDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const supportCase = casesApi.useOne(id)
  const update = casesApi.useUpdate(id)
  const remove = casesApi.useRemove()
  const canEdit = useCan('cases', 'edit')
  const canDelete = useCan('cases', 'delete')
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [closing, setClosing] = useState(false)

  if (supportCase.isPending) return <DetailSkeleton />
  if (supportCase.isError) return <p className="text-destructive">{errorMessage(supportCase.error)}</p>
  const c = supportCase.data

  const setStatus = (status: CaseStatus) => {
    if (status === 'closed') return setClosing(true)
    update.mutate({ status }, { onError: (e) => toast.error(errorMessage(e)) })
  }

  return (
    <>
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Casos
      </Link>
      <PageHeader
        kicker={['Caso', c.number, c.account?.name].filter(Boolean).join(' · ')}
        title={c.subject}
        actions={
          <>
            {canEdit && (
              <Button size="lg" variant="outline" onClick={() => setEditing(true)}>
                <Pencil /> Editar
              </Button>
            )}
            {canDelete && (
              <Button size="lg" variant="ghost" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash2 /> Eliminar
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <Tag color={statusColor(c.status)}>{CASE_STATUS_LABELS[c.status]}</Tag>
        <Tag color={PRIORITY_COLORS[c.priority]}>Prioridad: {CASE_PRIORITY_LABELS[c.priority]}</Tag>
        <Tag color="gray">Responsable: {c.owner?.name ?? 'Sin asignar'}</Tag>
        {c.closedAt && <Tag color="gray">Cerrado el {fmtDateTime(c.closedAt)}</Tag>}
        {c.externalId && <Tag color="gray">Id externo: {c.externalId}</Tag>}
      </div>
      <StatusPath
        steps={CASE_PATH}
        current={c.status}
        labels={CASE_STATUS_LABELS}
        onSelect={setStatus}
        disabled={!canEdit || update.isPending}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <RecordDetails sections={CASE_SECTIONS} record={c as unknown as Record<string, unknown>} />
          <Section title="Información del sistema">
            <AuditInfo record={c} />
          </Section>
        </div>
        <div className="flex flex-col gap-5">
          <ActivitiesPanel relatedType="cases" relatedId={c.id} canEdit={canEdit} />
          <RecordHistory entityType="cases" recordId={c.id} />
        </div>
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title={`Editar ${c.number}`}
          sections={CASE_SECTIONS}
          initialValues={formValuesOf(CASE_SECTIONS, c as unknown as Record<string, unknown>)}
          initialLabels={{ accountId: c.account?.name }}
          onSubmit={async (values) => {
            await update.mutateAsync(values)
            toast.success('Cambios guardados')
          }}
        />
      )}
      {closing && <CloseCaseDialog supportCase={c} onClose={() => setClosing(false)} />}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar caso"
        description={`Se eliminará ${c.number} con sus actividades. Si ya se resolvió, es mejor cerrarlo. No se puede deshacer.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(c.id, {
            onSuccess: () => {
              toast.success('Caso eliminado')
              navigate('/cases')
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}

/** Cerrar el caso, dejando escrito cómo se resolvió (opcional). */
function CloseCaseDialog({ supportCase, onClose }: { supportCase: SupportCase; onClose: () => void }) {
  const update = casesApi.useUpdate(supportCase.id)
  const [resolution, setResolution] = useState(supportCase.resolution ?? '')

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cerrar {supportCase.number}</DialogTitle>
          <DialogDescription>{supportCase.subject}</DialogDescription>
        </DialogHeader>
        <form
          id="close-case"
          onSubmit={(e) => {
            e.preventDefault()
            update.mutate(
              { status: 'closed', resolution: resolution.trim() || null },
              {
                onSuccess: () => {
                  toast.success('Caso cerrado')
                  onClose()
                },
                onError: (error) => toast.error(errorMessage(error)),
              },
            )
          }}
        >
          <FormField label="¿Cómo se resolvió?" htmlFor="resolution">
            <textarea
              id="resolution"
              rows={4}
              maxLength={5000}
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="w-full rounded-[10px] border border-input bg-field px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
            />
          </FormField>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="close-case" disabled={update.isPending}>
            Cerrar caso
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
