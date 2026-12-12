import { useState } from 'react'
import { CalendarClock, CheckCircle2, Circle, NotebookPen, Phone, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Section } from '@/components/PageHeader'
import { UserPicker } from '@/components/records/pickers'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorMessage } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import { ACTIVITY_TYPE_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth.store'
import type { Activity, ActivityType, RelatedType } from '@/types/api'
import { useActivities, useActivityMutations } from './api'

const ICONS = { task: CheckCircle2, call: Phone, meeting: Users, note: NotebookPen }

/** Convierte el valor de <input type="datetime-local"> a ISO (y viceversa). */
const toIso = (local: string) => (local ? new Date(local).toISOString() : null)

/** Lista relacionada "Actividad": registrar tareas, llamadas, reuniones y notas. */
export function ActivitiesPanel({
  relatedType,
  relatedId,
  canEdit,
}: {
  relatedType: RelatedType
  relatedId: string
  canEdit: boolean
}) {
  const activities = useActivities(relatedType, relatedId)
  const { update, remove } = useActivityMutations()

  const toggle = (a: Activity) =>
    update.mutate({ id: a.id, completed: !a.completedAt }, { onError: (e) => toast.error(errorMessage(e)) })

  return (
    <Section title="Actividad" aside={<span className="text-[13px] text-muted-foreground">{activities.data?.length ?? 0}</span>}>
      {canEdit && <NewActivityForm relatedType={relatedType} relatedId={relatedId} />}
      {activities.data?.length === 0 && <p className="px-5 pb-5 text-muted-foreground">Sin actividades todavía.</p>}
      <ul>
        {activities.data?.map((a) => {
          const Icon = ICONS[a.type]
          const isOpenTask = a.type === 'task' && !a.completedAt
          const overdue = isOpenTask && a.dueAt && new Date(a.dueAt) < new Date()
          return (
            <li key={a.id} className="group flex gap-3 border-t border-[#F0F1F4] px-5 py-3">
              {a.type === 'task' ? (
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => toggle(a)}
                  aria-label={a.completedAt ? 'Marcar como pendiente' : 'Marcar como completada'}
                  className="mt-0.5 flex-none text-brand disabled:opacity-60"
                >
                  {a.completedAt ? <CheckCircle2 className="size-5 text-success" /> : <Circle className="size-5" />}
                </button>
              ) : (
                <Icon className="mt-0.5 size-5 flex-none text-muted-foreground" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className={cn('font-semibold', a.type === 'task' && a.completedAt && 'text-muted-foreground line-through')}>
                    {a.subject}
                  </span>
                  <span className="text-xs text-muted-foreground">{ACTIVITY_TYPE_LABELS[a.type]}</span>
                </div>
                {a.description && <p className="mt-0.5 text-[13px] whitespace-pre-wrap text-[#374151]">{a.description}</p>}
                <div className={cn('mt-0.5 text-xs text-muted-foreground', overdue && 'font-semibold text-destructive')}>
                  {a.dueAt && (
                    <>
                      <CalendarClock className="mr-1 inline size-3.5" />
                      {fmtDateTime(a.dueAt)}
                      {overdue && ' · vencida'}
                      {' · '}
                    </>
                  )}
                  {a.assignedTo?.name ?? 'Sin asignar'} · creada por {a.createdBy?.name ?? 'Sistema'}
                </div>
              </div>
              {canEdit && (
                <button
                  type="button"
                  aria-label="Eliminar actividad"
                  onClick={() => remove.mutate(a.id)}
                  className="flex-none self-start text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

function NewActivityForm({ relatedType, relatedId }: { relatedType: RelatedType; relatedId: string }) {
  const me = useAuthStore((s) => s.user)!
  const { create } = useActivityMutations()
  const [type, setType] = useState<ActivityType>('task')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [assignedToId, setAssignedToId] = useState<string | null>(me.id)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim()) return
    create.mutate(
      {
        type,
        subject: subject.trim(),
        description: description.trim() || null,
        dueAt: toIso(dueAt),
        assignedToId,
        relatedType,
        relatedId,
      },
      {
        onSuccess: () => {
          setSubject('')
          setDescription('')
          setDueAt('')
          toast.success(`${ACTIVITY_TYPE_LABELS[type]} registrada`)
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 px-5 pb-4">
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(ACTIVITY_TYPE_LABELS) as ActivityType[]).map((t) => {
          const Icon = ICONS[t]
          return (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium',
                type === t ? 'border-brand bg-brand-soft text-brand-dark' : 'border-border bg-white text-[#374151]',
              )}
            >
              <Icon className="size-3.5" /> {ACTIVITY_TYPE_LABELS[t]}
            </button>
          )
        })}
      </div>
      <Input
        placeholder={type === 'note' ? 'Título de la nota' : type === 'meeting' ? 'Ej. Demo del SaaS' : 'Asunto'}
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
      />
      <textarea
        rows={2}
        placeholder="Descripción (opcional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="w-full rounded-[10px] border border-input bg-white px-3.5 py-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
      />
      {(type === 'task' || type === 'meeting') && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-[#374151]">
            {type === 'task' ? 'Fecha límite' : 'Fecha y hora'}
            <Input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-[13px] font-semibold text-[#374151]">
            Asignada a
            <UserPicker value={assignedToId} onChange={setAssignedToId} />
          </label>
        </div>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={!subject.trim() || create.isPending}>
          {type === 'task' ? 'Crear tarea' : type === 'meeting' ? 'Agendar reunión' : 'Registrar'}
        </Button>
      </div>
    </form>
  )
}
