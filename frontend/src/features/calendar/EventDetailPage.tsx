import { useState } from 'react'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { RecordDetails } from '@/components/records/RecordDetails'
import { formValuesOf } from '@/components/records/fields'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { Button } from '@/components/ui/button'
import { DetailSkeleton } from '@/components/skeletons'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { toTaskInput } from '@/features/tasks/config'
import { errorMessage } from '@/lib/api'
import { useAuthStore, useCan } from '@/stores/auth.store'
import { EVENT_DETAIL_SECTIONS, EVENT_SECTIONS, calendarApi, fmtEventTime } from './config'

export function EventDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const event = calendarApi.useOne(id)
  const update = calendarApi.useUpdate(id)
  const remove = calendarApi.useRemove()
  const canDelete = useCan('calendar', 'delete')
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (event.isPending) return <DetailSkeleton />
  if (event.isError) return <p className="text-destructive">{errorMessage(event.error)}</p>
  const e = event.data
  const record = { ...e, owner: e.assignedTo } as unknown as Record<string, unknown>

  return (
    <>
      <Link to="/calendar" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Calendario
      </Link>
      <PageHeader
        kicker={['Evento', e.relatedName].filter(Boolean).join(' · ')}
        title={e.subject}
        actions={
          <>
            {e.canEdit && (
              <Button size="lg" variant="outline" onClick={() => setEditing(true)}>
                <Pencil /> Editar
              </Button>
            )}
            {e.canEdit && canDelete && (
              <Button size="lg" variant="ghost" className="text-destructive" onClick={() => setDeleting(true)}>
                <Trash2 /> Eliminar
              </Button>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <Tag>{fmtEventTime(e)}</Tag>
        <Tag color="gray">{e.assignedToId === me?.id ? 'Mi calendario' : `Calendario de ${e.assignedTo?.name ?? 'nadie'}`}</Tag>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <RecordDetails sections={EVENT_DETAIL_SECTIONS} record={record} />
          <Section title="Información del sistema">
            <AuditInfo record={e} />
          </Section>
        </div>
        <RecordHistory entityType="calendar" recordId={e.id} />
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title="Editar evento"
          sections={EVENT_SECTIONS}
          initialValues={formValuesOf(EVENT_SECTIONS, record)}
          initialLabels={{ related: e.relatedName }}
          onSubmit={async (values) => {
            await update.mutateAsync(toTaskInput(values))
            toast.success('Cambios guardados')
          }}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar evento"
        description={`Se eliminará “${e.subject}” del calendario. No se puede deshacer.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(e.id, {
            onSuccess: () => {
              toast.success('Evento eliminado')
              navigate('/calendar')
            },
            onError: (error) => toast.error(errorMessage(error)),
          })
        }
      />
    </>
  )
}
