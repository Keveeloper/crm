import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader, Section } from '@/components/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { ListSkeleton } from '@/components/skeletons'
import { useMyActivities } from '@/features/activities/api'
import { TaskCheck } from '@/features/tasks/TaskCheck'
import { isOverdue } from '@/features/tasks/config'
import { api } from '@/lib/api'
import { fmtDate, fmtDateTime, fmtMoney } from '@/lib/format'
import { LEAD_STATUS_LABELS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { useAuthStore, useCan } from '@/stores/auth.store'
import type { CaseStats, LeadStatus, OpportunityStats } from '@/types/api'

const OPEN_STATUSES: LeadStatus[] = ['new', 'contacted', 'following_up']
const BAR_COLORS: Record<LeadStatus, string> = {
  new: 'bg-brand',
  contacted: 'bg-[#0E9384]',
  following_up: 'bg-[#E0620B]',
  unqualified: 'bg-[#98A2B3]',
  converted: 'bg-success',
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user)!
  const organization = useAuthStore((s) => s.organization)
  const canLeads = useCan('leads')
  const [today] = useState(() => new Date().toISOString())
  const stats = useQuery({
    queryKey: ['leads', 'stats'],
    enabled: canLeads,
    queryFn: async () => (await api.get<Partial<Record<LeadStatus, number>>>('/leads/stats')).data,
  })
  const canOpportunities = useCan('opportunities')
  const opportunities = useQuery({
    queryKey: ['opportunities', 'stats'],
    enabled: canOpportunities,
    queryFn: async () => (await api.get<OpportunityStats>('/opportunities/stats')).data,
  })
  const canCases = useCan('cases')
  const cases = useQuery({
    queryKey: ['cases', 'stats'],
    enabled: canCases,
    queryFn: async () => (await api.get<CaseStats>('/cases/stats')).data,
  })
  const o = opportunities.data
  const c = cases.data
  const s = stats.data ?? {}
  const open = OPEN_STATUSES.reduce((sum, k) => sum + (s[k] ?? 0), 0)
  const max = Math.max(1, ...Object.values(s).map(Number))

  const kpis = [
    { label: 'Candidatos activos', value: canLeads ? String(open) : '—', sub: `${s.new ?? 0} nuevos sin contactar`, loading: stats.isLoading },
    { label: 'Candidatos convertidos', value: canLeads ? String(s.converted ?? 0) : '—', sub: 'Pasaron a cuenta', loading: stats.isLoading },
    { label: 'Oportunidades abiertas', value: o ? String(o.openCount) : '—', sub: o ? `${fmtMoney(o.openAmount)} en juego` : '', loading: opportunities.isLoading },
    { label: 'Ganado este mes', value: o ? fmtMoney(o.wonAmount) : '—', sub: o ? `${o.wonCount} ventas · ${fmtMoney(o.wonRenewalAmount)} en renovaciones` : '', loading: opportunities.isLoading },
    ...(canCases
      ? [{ label: 'Casos abiertos', value: c ? String(c.open) : '—', sub: c ? `${c.urgent} urgentes · ${c.unassigned} sin asignar` : '', loading: cases.isLoading }]
      : []),
  ]

  return (
    <>
      <PageHeader
        kicker="Inicio"
        title={`Hola, ${user.name.split(' ')[0]}`}
        actions={<span className="text-[13px] text-muted-foreground">{organization?.name} · {fmtDate(today)}</span>}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="flex flex-col gap-2 rounded-2xl border border-border bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)]"
          >
            <span className="text-[13px] font-medium text-muted-foreground">{k.label}</span>
            {k.loading ? (
              <>
                <Skeleton className="my-0.5 h-7 w-24" />
                <Skeleton className="h-3.5 w-36" />
              </>
            ) : (
              <>
                <span className="text-[clamp(22px,2.4vw,28px)] leading-tight font-bold tracking-[-0.02em]">{k.value}</span>
                <span className="text-xs text-muted-foreground">{k.sub}</span>
              </>
            )}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <MyTasks />
        {canLeads && (
          <Section title="Candidatos por estado">
            <ul className="flex flex-col gap-3 px-5 pb-5">
              {(Object.keys(LEAD_STATUS_LABELS) as LeadStatus[]).map((k) => (
                <li key={k}>
                  <Link to="/leads" className="block">
                    <div className="mb-1 flex justify-between text-[13px]">
                      <span className="font-medium">{LEAD_STATUS_LABELS[k]}</span>
                      {stats.isLoading ? <Skeleton className="h-4 w-6" /> : <span className="text-muted-foreground">{s[k] ?? 0}</span>}
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#F2F4F7]">
                      <div className={cn('h-full rounded-full', BAR_COLORS[k])} style={{ width: `${((s[k] ?? 0) / max) * 100}%` }} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </>
  )
}

/** Tareas abiertas y próximas reuniones asignadas a mí. */
function MyTasks() {
  const activities = useMyActivities()
  const canTasks = useCan('tasks')
  const canCalendar = useCan('calendar')

  return (
    <Section
      title="Mis tareas y reuniones"
      aside={
        canTasks ? (
          <Link to="/tasks" className="text-[13px] font-semibold text-brand hover:underline">
            Ver todas las tareas
          </Link>
        ) : (
          <span className="text-[13px] text-muted-foreground">{activities.data?.length}</span>
        )
      }
    >
      {activities.isLoading && <ListSkeleton rows={4} />}
      {activities.data?.length === 0 && <p className="px-5 pb-5 text-muted-foreground">No tienes pendientes. 🎉</p>}
      <ul>
        {activities.data?.map((a) => {
          const overdue = isOverdue(a)
          const href = a.type === 'task' ? canTasks && `/tasks/${a.id}` : canCalendar && `/calendar/${a.id}`
          return (
            <li key={a.id} className="flex gap-3 border-t border-[#F0F1F4] px-5 py-3">
              {a.type === 'task' ? (
                <TaskCheck task={a} />
              ) : (
                <Users className="mt-0.5 size-5 flex-none text-muted-foreground" />
              )}
              <div className="min-w-0">
                {href ? (
                  <Link to={href} className="font-semibold hover:text-brand hover:underline">
                    {a.subject}
                  </Link>
                ) : (
                  <div className="font-semibold">{a.subject}</div>
                )}
                <div className={cn('text-xs text-muted-foreground', overdue && 'font-semibold text-destructive')}>
                  {a.dueAt ? fmtDateTime(a.dueAt) : 'Sin fecha'}
                  {overdue && ' · vencida'}
                  {a.relatedName && (
                    <>
                      {' · '}
                      <Link to={`/${a.relatedType}/${a.relatedId}`} className="font-semibold text-brand hover:underline">
                        {a.relatedName}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
