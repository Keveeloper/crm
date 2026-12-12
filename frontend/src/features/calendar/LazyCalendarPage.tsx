import { Suspense, lazy } from 'react'

const CalendarPage = lazy(() => import('./CalendarPage').then((m) => ({ default: m.CalendarPage })))

/** La librería del calendario solo se descarga al entrar a él. */
export function LazyCalendarPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Cargando…</p>}>
      <CalendarPage />
    </Suspense>
  )
}
