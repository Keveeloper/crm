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
import { authorOf, happenedAt, type CALLS } from './config'

/** Detalle de una llamada o nota. */
export function LogDetailPage({ config }: { config: typeof CALLS }) {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const log = config.api.useOne(id)
  const update = config.api.useUpdate(id)
  const remove = config.api.useRemove()
  // Además del permiso del módulo, cuenta el del registro relacionado (igual que en la API).
  const canEditRelated = useCan(log.data?.relatedType ?? config.module, 'edit')
  const canEdit = useCan(config.module, 'edit') && (canEditRelated || log.data?.assignedToId === me?.id)
  const canDelete = useCan(config.module, 'delete') && canEditRelated
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const name = config.singular.toLowerCase()

  if (log.isPending) return <DetailSkeleton />
  if (log.isError) return <p className="text-destructive">{errorMessage(log.error)}</p>
  const a = log.data
  const record = { ...a, owner: a.assignedTo } as unknown as Record<string, unknown>

  return (
    <>
      <Link to={`/${config.module}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> {config.plural}
      </Link>
      <PageHeader
        kicker={[config.singular, a.relatedName].filter(Boolean).join(' · ')}
        title={a.subject}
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
        <Tag color="blue">{happenedAt(a)}</Tag>
        <Tag color="gray">{authorOf(a)}</Tag>
        {a.createdVia && <Tag color="gray">Registrada desde {a.createdVia}</Tag>}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <RecordDetails sections={config.sections} record={record} />
          <Section title="Información del sistema">
            <AuditInfo record={a} />
          </Section>
        </div>
        <RecordHistory entityType={config.module} recordId={a.id} />
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title={`Editar ${name}`}
          sections={config.sections}
          initialValues={formValuesOf(config.sections, record)}
          initialLabels={{ related: a.relatedName }}
          onSubmit={async (values) => {
            await update.mutateAsync(toTaskInput(values))
            toast.success('Cambios guardados')
          }}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Eliminar ${name}`}
        description={`Se eliminará “${a.subject}”. No se puede deshacer.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(a.id, {
            onSuccess: () => {
              toast.success(`${config.singular} eliminada`)
              navigate(`/${config.module}`)
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}
