import { create } from 'zustand'

export const CALENDAR_VIEWS = {
  dayGridMonth: 'Mes',
  timeGridWeek: 'Semana',
  timeGridDay: 'Día',
  listWeek: 'Agenda',
} as const
export type CalendarView = keyof typeof CALENDAR_VIEWS

/** '' = todos, 'mine' = solo el mío, 'shared' = solo los que me comparten. */
export type CalendarScope = '' | 'mine' | 'shared'

interface CalendarState {
  view: CalendarView
  date: string | undefined
  scope: CalendarScope
  /** Calendarios compartidos ocultos (id de su dueño). */
  hidden: string[]
  showTasks: boolean
  set: (changes: Partial<Omit<CalendarState, 'set'>>) => void
}

/** Vista, fecha y filtros, para encontrarlos igual al volver de un evento. */
export const useCalendarStore = create<CalendarState>()((set) => ({
  // En el celular el mes queda muy apretado: se empieza por la agenda.
  view: window.innerWidth < 768 ? 'listWeek' : 'dayGridMonth',
  date: undefined,
  scope: '',
  hidden: [],
  showTasks: true,
  set,
}))
