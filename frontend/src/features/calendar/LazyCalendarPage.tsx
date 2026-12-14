import { Suspense, lazy } from 'react'
import { PageSkeleton } from '@/components/skeletons'

const CalendarPage = lazy(() => import('./CalendarPage').then((m) => ({ default: m.CalendarPage })))

/** La librería del calendario solo se descarga al entrar a él. */
export function LazyCalendarPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CalendarPage />
    </Suspense>
  )
}
