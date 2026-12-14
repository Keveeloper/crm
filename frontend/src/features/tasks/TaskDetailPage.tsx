import { useState } from 'react'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PageHeader, Section, Tag } from '@/components/PageHeader'
import { RecordDetails } from '@/components/records/RecordDetails'
import { formValuesOf } from '@/components/records/fields'
import { RecordFormDialog } from '@/components/records/RecordFormDialog'
import { StatusPath } from '@/components/records/StatusPath'
import { Button } from '@/components/ui/button'
import { DetailSkeleton } from '@/components/skeletons'
import { AuditInfo, RecordHistory } from '@/features/history/RecordHistory'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, statusColor } from '@/lib/labels'
import { useAuthStore, useCan } from '@/stores/auth.store'
import { TASK_PATH, TASK_PRIORITY_COLORS, TASK_SECTIONS, isOverdue, tasksApi, toTaskInput } from './config'

export function TaskDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const task = tasksApi.useOne(id)
  const update = tasksApi.useUpdate(id)
  const remove = tasksApi.useRemove()
  // Además del permiso del módulo, cuenta el del registro relacionado (igual que en la API).
  const canEditRelated = useCan(task.data?.relatedType ?? 'tasks', 'edit')
  const canEdit = useCan('tasks', 'edit') && (canEditRelated || task.data?.assignedToId === me?.id)
  const canDelete = useCan('tasks', 'delete') && canEditRelated
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (task.isPending) return <DetailSkeleton />
  if (task.isError) return <p className="text-destructive">{errorMessage(task.error)}</p>
  const t = task.data
  const record = { ...t, owner: t.assignedTo } as unknown as Record<string, unknown>

  return (
    <>
      <Link to="/tasks" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Tareas
      </Link>
      <PageHeader
        kicker={['Tarea', t.relatedName].filter(Boolean).join(' · ')}
        title={t.subject}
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
        <Tag color={statusColor(t.status)}>{TASK_STATUS_LABELS[t.status]}</Tag>
        {isOverdue(t) && <Tag color="red">Vencida</Tag>}
        <Tag color={TASK_PRIORITY_COLORS[t.priority]}>Prioridad: {TASK_PRIORITY_LABELS[t.priority]}</Tag>
        <Tag color="gray">Asignada a: {t.assignedTo?.name ?? 'Sin asignar'}</Tag>
        {t.completedAt && <Tag color="gray">Completada el {fmtDateTime(t.completedAt)}</Tag>}
      </div>
      <StatusPath
        steps={TASK_PATH}
        current={t.status}
        labels={TASK_STATUS_LABELS}
        onSelect={(status) => update.mutate({ status }, { onError: (e) => toast.error(errorMessage(e)) })}
        disabled={!canEdit || update.isPending}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <RecordDetails sections={TASK_SECTIONS} record={record} />
          <Section title="Información del sistema">
            <AuditInfo record={t} />
          </Section>
        </div>
        <RecordHistory entityType="tasks" recordId={t.id} />
      </div>

      {editing && (
        <RecordFormDialog
          open
          onOpenChange={setEditing}
          title="Editar tarea"
          sections={TASK_SECTIONS}
          initialValues={formValuesOf(TASK_SECTIONS, record)}
          initialLabels={{ related: t.relatedName }}
          onSubmit={async (values) => {
            await update.mutateAsync(toTaskInput(values))
            toast.success('Cambios guardados')
          }}
        />
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Eliminar tarea"
        description={`Se eliminará “${t.subject}”. Si ya se hizo, es mejor marcarla como completada. No se puede deshacer.`}
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(t.id, {
            onSuccess: () => {
              toast.success('Tarea eliminada')
              navigate('/tasks')
            },
            onError: (e) => toast.error(errorMessage(e)),
          })
        }
      />
    </>
  )
}
