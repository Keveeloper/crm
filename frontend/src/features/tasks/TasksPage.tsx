import { useState } from 'react'
import { Plus } from 'lucide-react'
import { PageHeader, Tag } from '@/components/PageHeader'
import { FilterChips, RecordList, type Column } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { fmtDateTime } from '@/lib/format'
import { RELATED_TYPE_LABELS, TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, optionsOf, statusColor } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { useCan } from '@/stores/auth.store'
import type { Activity, TaskStatus } from '@/types/api'
import { NewTaskDialog } from './NewTaskDialog'
import { TaskCheck } from './TaskCheck'
import { TASK_PRIORITY_COLORS, isOverdue, tasksApi } from './config'

const related = (t: Activity) =>
  t.relatedType && (
    <>
      <span className="text-muted-foreground">{RELATED_TYPE_LABELS[t.relatedType]} · </span>
      {t.relatedName}
    </>
  )

const dueDate = (t: Activity) =>
  t.dueAt && (
    <span className={cn(isOverdue(t) && 'font-semibold text-destructive')}>
      {fmtDateTime(t.dueAt)}
      {isOverdue(t) && ' · vencida'}
    </span>
  )

/** En móvil, el registro y la fecha van debajo del asunto para no tener que deslizar la tabla. */
const columnsFor = (canEdit: boolean): Column<Activity>[] => [
  {
    label: 'Asunto',
    render: (t) => (
      <span className="flex min-w-44 gap-2.5 whitespace-normal">
        <TaskCheck task={t} disabled={!canEdit} />
        <span className="min-w-0 self-center">
          <span className={cn(t.completedAt && 'text-muted-foreground line-through')}>{t.subject}</span>
          <span className="flex flex-col text-xs font-normal md:hidden">
            {related(t) && <span>{related(t)}</span>}
            {dueDate(t)}
          </span>
        </span>
      </span>
    ),
  },
  {
    label: 'Relacionado con',
    render: related,
    className: 'hidden md:table-cell max-w-xs truncate',
  },
  { label: 'Fecha límite', render: dueDate, className: 'hidden md:table-cell' },
  {
    label: 'Prioridad',
    render: (t) => <Tag color={TASK_PRIORITY_COLORS[t.priority]}>{TASK_PRIORITY_LABELS[t.priority]}</Tag>,
    className: 'hidden md:table-cell',
  },
  { label: 'Estado', render: (t) => <Tag color={statusColor(t.status)}>{TASK_STATUS_LABELS[t.status]}</Tag> },
  { label: 'Asignada a', render: (t) => t.assignedTo?.name ?? 'Sin asignar', className: 'hidden lg:table-cell' },
]

export function TasksPage() {
  const canEdit = useCan('tasks', 'edit')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<TaskStatus | 'open' | 'overdue' | ''>('open')
  const [assignedTo, setAssignedTo] = useState<'me' | 'none' | ''>('')
  const [creating, setCreating] = useState(false)
  const tasks = tasksApi.useList({
    page,
    search: search || undefined,
    status: status === 'open' || status === 'overdue' ? undefined : status || undefined,
    openOnly: status === 'open' || undefined,
    overdue: status === 'overdue' || undefined,
    assignedToId: assignedTo || undefined,
  })

  return (
    <>
      <PageHeader
        kicker="Actividades"
        title="Tareas"
        actions={
          canEdit && (
            <Button size="lg" onClick={() => setCreating(true)}>
              <Plus /> Nueva tarea
            </Button>
          )
        }
      />
      <RecordList
        data={tasks.data}
        isLoading={tasks.isPending}
        columns={columnsFor(canEdit)}
        basePath="/tasks"
        search={search}
        onSearch={setSearch}
        page={page}
        onPage={setPage}
        searchPlaceholder="Buscar por asunto o descripción"
        emptyText="No hay tareas con estos filtros."
        filters={
          <>
            <FilterChips
              value={status}
              onChange={(v) => {
                setStatus(v)
                setPage(1)
              }}
              options={[
                { value: 'open', label: 'Abiertas' },
                { value: 'overdue', label: 'Vencidas' },
                ...optionsOf(TASK_STATUS_LABELS),
                { value: '', label: 'Todas' },
              ]}
            />
            <FilterChips
              value={assignedTo}
              onChange={(v) => {
                setAssignedTo(v)
                setPage(1)
              }}
              options={[
                { value: '', label: 'Del equipo' },
                { value: 'me', label: 'Mías' },
                { value: 'none', label: 'Sin asignar' },
              ]}
            />
          </>
        }
      />
      {creating && <NewTaskDialog onClose={() => setCreating(false)} />}
    </>
  )
}
