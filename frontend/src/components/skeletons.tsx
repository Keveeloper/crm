import { Section } from '@/components/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { TableCell, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'

/** Anchos distintos para que no parezca una cuadrícula. */
const WIDTHS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-2/3', 'w-1/3']
const widthOf = (i: number) => WIDTHS[i % WIDTHS.length]
const times = (count: number) => Array.from({ length: count }, (_, i) => i)

/** Para lectores de pantalla: las figuras grises no dicen nada. */
const Loading = () => (
  <span role="status" className="sr-only">
    Cargando…
  </span>
)

/** Filas de una tabla. `columns`: la clase de cada columna, para ocultar en el celular las mismas que la tabla. */
export function TableSkeleton({ columns, rows = 8 }: { columns: (string | undefined)[]; rows?: number }) {
  return times(rows).map((row) => (
    <TableRow key={row} className="hover:bg-transparent">
      {columns.map((className, i) => (
        <TableCell key={i} className={i === 0 ? 'px-5 py-3' : className}>
          {row === 0 && i === 0 && <Loading />}
          <Skeleton className={cn('h-5', i === 0 ? cn('min-w-32', widthOf(row)) : 'w-20', className?.includes('text-right') && 'ml-auto')} />
        </TableCell>
      ))}
    </TableRow>
  ))
}

/** Filas de una lista relacionada (dentro de una Section). */
export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div>
      <Loading />
      {times(rows).map((row) => (
        <div key={row} className="flex items-center gap-3 border-t border-[#F0F1F4] px-5 py-3.5">
          <Skeleton className={cn('h-4', widthOf(row))} />
          <Skeleton className="ml-auto h-4 w-16" />
        </div>
      ))}
    </div>
  )
}

/** Campos de un formulario o de los detalles de un registro. */
export function FieldsSkeleton({ fields = 8 }: { fields?: number }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-5 px-5 pb-6 sm:grid-cols-2">
      <Loading />
      {times(fields).map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className={cn('h-4', widthOf(i))} />
        </div>
      ))}
    </div>
  )
}

/** Página de detalle de un registro: volver, título, datos y listas relacionadas. */
export function DetailSkeleton() {
  return (
    <>
      <Skeleton className="h-4 w-24" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-8 w-72 max-w-full" />
      </div>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <Section title="Detalles">
          <FieldsSkeleton />
        </Section>
        <div className="hidden flex-col gap-5 lg:flex">
          {times(2).map((i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-border bg-white">
              <Skeleton className="m-5 h-5 w-32" />
              <ListSkeleton />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/** Página con una sola tarjeta grande, como el calendario. */
export function PageSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="p-4">
          <Skeleton className="h-9 w-full max-w-sm" />
        </div>
        <ListSkeleton rows={8} />
      </div>
    </>
  )
}

/** Al abrir el CRM, mientras se comprueba la sesión. */
export function AppSkeleton() {
  return (
    <div className="min-h-screen">
      <div className="flex h-16 items-center gap-5 bg-brand px-[clamp(16px,3vw,32px)]">
        <Skeleton className="h-8 w-28 bg-white/20" />
        <div className="ml-3 hidden gap-5 xl:flex">
          {times(8).map((i) => (
            <Skeleton key={i} className="h-5 w-20 bg-white/15" />
          ))}
        </div>
        <Skeleton className="ml-auto size-[38px] rounded-full bg-white/20" />
      </div>
      <div className="mx-auto flex max-w-[1720px] flex-col gap-5 p-[clamp(16px,3vw,32px)]">
        <PageSkeleton />
      </div>
    </div>
  )
}
