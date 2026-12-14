import { useRef, useState } from 'react'
import FullCalendar, { type CalendarRef, type DayHeaderInfo, type EventChangeInfo, type EventInput } from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import interactionPlugin from '@fullcalendar/react/interaction'
import listPlugin from '@fullcalendar/react/list'
import esLocale from '@fullcalendar/react/locales/es'
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/classic/theme.css'
import '@fullcalendar/react/themes/classic/palette.css'
import './calendar.css'
import { ChevronLeft, ChevronRight, Plus, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { FilterChips } from '@/components/records/RecordList'
import { Button } from '@/components/ui/button'
import { useActivityMutations } from '@/features/activities/api'
import { errorMessage } from '@/lib/api'
import { optionsOf } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { useAuthStore, useCan } from '@/stores/auth.store'
import type { CalendarItem } from '@/types/api'
import { useCalendarRange, useCalendarShares, type DateRange } from './api'
import { CALENDAR_VIEWS, useCalendarStore, type CalendarView } from './calendar.store'
import { MY_COLOR, sharedColor } from './config'
import { ItemDialog } from './ItemDialog'
import { NewEventDialog } from './NewEventDialog'
import { ShareDialog } from './ShareDialog'

const PLUGINS = [classicThemePlugin, dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]

/** Encabezado de la semana. En el celular solo cabe la inicial del día, y sin esto no saldría el número. */
const weekHeader = (d: DayHeaderInfo) => (d.isNarrow ? `${d.weekdayText.slice(0, 1)} ${d.dayNumberText}` : d.text)

/** Al elegir un día sin hora, el evento se propone a las 9 a. m. */
const atHour = (date: Date, hour: number) => {
  const d = new Date(date)
  d.setHours(hour, 0, 0, 0)
  return d
}

export function CalendarPage() {
  const me = useAuthStore((s) => s.user)!
  const canEdit = useCan('calendar', 'edit')
  const { view, date, scope, hidden, showTasks, set } = useCalendarStore()
  const calendar = useRef<CalendarRef>(null)
  const [title, setTitle] = useState('')
  const [range, setRange] = useState<DateRange | null>(null)
  const [creating, setCreating] = useState<{ start?: Date; end?: Date } | null>(null)
  const [opened, setOpened] = useState<CalendarItem | null>(null)
  const [sharing, setSharing] = useState(false)
  const items = useCalendarRange(range)
  const shares = useCalendarShares()
  const { update } = useActivityMutations()

  const shared = shares.data?.sharedWithMe ?? []
  const colors = new Map(shared.map((u, i) => [u.id, sharedColor(i)]))
  const isVisible = (item: CalendarItem) => {
    if (item.type === 'task' && !showTasks) return false
    if (item.assignedToId === me.id) return scope !== 'shared'
    return scope !== 'mine' && !hidden.includes(item.assignedToId!)
  }
  const events = (items.data ?? []).filter(isVisible).map((item): EventInput => {
    const isTask = item.type === 'task'
    return {
      id: item.id,
      title: isTask ? `${item.completedAt ? '☑' : '☐'} ${item.subject}` : item.subject,
      start: item.dueAt!,
      end: item.endAt ?? undefined,
      color: colors.get(item.assignedToId!) ?? MY_COLOR,
      contrastColor: '#fff',
      className: cn('cursor-pointer', item.completedAt && 'line-through opacity-60'),
      // Solo se arrastra lo propio, para no mover por accidente lo de otra persona.
      startEditable: item.canEdit && item.assignedToId === me.id,
      durationEditable: item.canEdit && item.assignedToId === me.id && !isTask,
      extendedProps: { item },
    }
  })

  const api = () => calendar.current?.getApi()
  const move = ({ event, revert }: EventChangeInfo) => {
    const item = event.extendedProps.item as CalendarItem
    update.mutate(
      { id: item.id, dueAt: event.start!.toISOString(), ...(item.type === 'meeting' && event.end && { endAt: event.end.toISOString() }) },
      {
        onSuccess: () => toast.success(item.type === 'task' ? 'Tarea reprogramada' : 'Evento reprogramado'),
        onError: (e) => {
          revert()
          toast.error(errorMessage(e))
        },
      },
    )
  }

  return (
    <>
      <PageHeader
        kicker="Actividades"
        title="Calendario"
        actions={
          <>
            <Button size="lg" variant="outline" disabled={!shares.data} onClick={() => setSharing(true)}>
              <Share2 /> Compartir
            </Button>
            {canEdit && (
              <Button size="lg" onClick={() => setCreating({})}>
                <Plus /> Nuevo evento
              </Button>
            )}
          </>
        }
      />
      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-[#F0F1F4] p-4">
          <FilterChips
            value={scope}
            onChange={(v) => set({ scope: v })}
            options={[
              { value: '', label: 'Todos' },
              { value: 'mine', label: 'Mi calendario' },
              { value: 'shared', label: 'Compartidos conmigo' },
            ]}
          />
          <div className="flex flex-wrap gap-1.5">
            {scope !== 'mine' &&
              shared.map((u) => (
                <ToggleChip
                  key={u.id}
                  on={!hidden.includes(u.id)}
                  color={colors.get(u.id)}
                  onClick={() => set({ hidden: hidden.includes(u.id) ? hidden.filter((x) => x !== u.id) : [...hidden, u.id] })}
                >
                  {u.name}
                </ToggleChip>
              ))}
            <ToggleChip on={showTasks} onClick={() => set({ showTasks: !showTasks })}>
              Tareas con fecha
            </ToggleChip>
          </div>
          {scope === 'shared' && shares.data && shared.length === 0 && (
            <span className="text-[13px] text-muted-foreground">Nadie te ha compartido su calendario todavía.</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 p-4">
          <div className="flex items-center gap-1.5">
            <Button size="icon" variant="outline" aria-label="Anterior" onClick={() => api()?.prev()}>
              <ChevronLeft />
            </Button>
            <Button size="icon" variant="outline" aria-label="Siguiente" onClick={() => api()?.next()}>
              <ChevronRight />
            </Button>
            <Button variant="outline" onClick={() => api()?.today()}>
              Hoy
            </Button>
          </div>
          <h2 className="text-base font-bold tracking-[-0.01em] first-letter:uppercase">{title}</h2>
          <div className="md:ml-auto">
            <FilterChips value={view} onChange={(v) => api()?.changeView(v as CalendarView)} options={optionsOf(CALENDAR_VIEWS)} />
          </div>
        </div>
        {items.isError && <p className="px-5 pb-4 text-destructive">{errorMessage(items.error)}</p>}
        <div className={cn('crm-calendar', items.isLoading && 'animate-pulse')} aria-busy={items.isLoading}>
          <FullCalendar
            ref={calendar}
            plugins={PLUGINS}
            locale={esLocale}
            headerToolbar={false}
            initialView={view}
            initialDate={date}
            height={view.startsWith('timeGrid') ? 680 : 'auto'}
            scrollTime="07:00"
            allDaySlot={false}
            nowIndicator
            dayMaxEvents={3}
            defaultTimedEventDuration="00:30"
            eventTimeFormat={{ hour: 'numeric', minute: '2-digit', hour12: true }}
            slotHeaderFormat={{ hour: 'numeric', hour12: true }}
            views={{ timeGridWeek: { dayHeaderContent: weekHeader } }}
            events={events}
            selectable={canEdit}
            selectMinDistance={5}
            datesSet={({ start, end, view: v }) => {
              setTitle(v.title)
              setRange({ from: start.toISOString(), to: end.toISOString() })
              set({ view: v.type as CalendarView, date: v.currentStart.toISOString() })
            }}
            dateClick={({ date: day, allDay }) => canEdit && setCreating({ start: allDay ? atHour(day, 9) : day })}
            select={({ start, end, allDay }) => {
              if (!allDay) return setCreating({ start, end })
              // El fin de la selección es el día siguiente al último elegido.
              const last = new Date(end.getTime() - 1)
              setCreating({ start: atHour(start, 9), end: atHour(last, 18) })
            }}
            eventClick={({ event }) => setOpened(event.extendedProps.item as CalendarItem)}
            eventDrop={move}
            eventResize={move}
          />
        </div>
      </div>
      {creating && <NewEventDialog {...creating} onClose={() => setCreating(null)} />}
      {opened && <ItemDialog item={opened} onClose={() => setOpened(null)} />}
      {sharing && shares.data && <ShareDialog shares={shares.data} onClose={() => setSharing(false)} />}
    </>
  )
}

/** Chip que se prende y se apaga, con el color del calendario. */
function ToggleChip({ on, color, onClick, children }: { on: boolean; color?: string; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-white px-3 text-[13px] font-medium text-[#374151] transition-colors hover:bg-muted',
        !on && 'text-muted-foreground line-through opacity-60',
      )}
    >
      {color && <span className="size-2.5 rounded-full" style={{ background: color }} />}
      {children}
    </button>
  )
}
