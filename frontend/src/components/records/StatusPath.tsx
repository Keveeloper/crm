import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * "Ruta" de estados tipo Salesforce: pasos con chevrons; los anteriores quedan marcados.
 * En móvil los pasos van en cuadrícula (sin scroll) y la acción secundaria debajo, a todo el ancho.
 */
export function StatusPath<V extends string>({
  steps,
  current,
  labels,
  onSelect,
  disabled,
  action,
}: {
  steps: readonly V[]
  current: V
  labels: Record<V, string>
  onSelect?: (value: V) => void
  disabled?: boolean
  /** Botón para salir de la ruta: "Marcar perdida", "Marcar rechazada"… */
  action?: ReactNode
}) {
  const index = steps.indexOf(current)
  const path = (
    <div
      className={cn(
        'grid min-w-0 flex-1 gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-[0_1px_2px_rgba(16,24,40,.04)] md:flex md:gap-0 md:overflow-x-auto',
        steps.length === 3 ? 'grid-cols-3' : 'grid-cols-2',
      )}
    >
      {steps.map((step, i) => {
        const done = index >= 0 && i < index
        const active = i === index
        return (
          <button
            key={step}
            type="button"
            disabled={disabled || active || !onSelect}
            onClick={() => onSelect?.(step)}
            className={cn(
              'flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] px-2 py-2 text-[13px] font-semibold transition-colors',
              steps.length % 2 === 1 && steps.length > 3 && 'last:col-span-2',
              'md:-ml-1 md:min-h-0 md:min-w-[100px] md:flex-1 md:rounded-none md:px-4 md:first:ml-0',
              'md:[clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%,10px_50%)] md:first:rounded-l-xl md:first:[clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%)] md:last:rounded-r-xl md:last:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%,10px_50%)]',
              active && 'bg-brand text-brand-foreground',
              done && 'bg-success-soft text-success',
              !active && !done && 'bg-secondary text-[#667085] dark:text-muted-foreground enabled:hover:bg-brand-soft enabled:hover:text-brand-dark',
            )}
          >
            {done ? <Check className="size-3.5 flex-none" /> : <span className="opacity-70 md:hidden">{i + 1}.</span>}
            {labels[step]}
          </button>
        )
      })}
    </div>
  )
  if (!action) return path
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3 max-md:*:data-[slot=button]:h-11 max-md:*:data-[slot=button]:w-full max-md:*:data-[slot=button]:border-border max-md:*:data-[slot=button]:bg-card">
      {path}
      {action}
    </div>
  )
}
