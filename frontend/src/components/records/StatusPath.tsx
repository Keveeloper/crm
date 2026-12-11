import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/** "Ruta" de estados tipo Salesforce: pasos con chevrons; los anteriores quedan marcados. */
export function StatusPath<V extends string>({
  steps,
  current,
  labels,
  onSelect,
  disabled,
}: {
  steps: readonly V[]
  current: V
  labels: Record<V, string>
  onSelect?: (value: V) => void
  disabled?: boolean
}) {
  const index = steps.indexOf(current)
  return (
    <div className="flex overflow-x-auto rounded-2xl border border-border bg-white p-1.5 shadow-[0_1px_2px_rgba(16,24,40,.04)]">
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
              'flex min-w-[120px] flex-1 items-center justify-center gap-1.5 px-4 py-2 text-[13px] font-semibold transition-colors',
              '[clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%,10px_50%)] first:rounded-l-xl first:[clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%)] last:rounded-r-xl last:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%,10px_50%)]',
              active && 'bg-brand text-white',
              done && 'bg-success-soft text-success',
              !active && !done && 'bg-[#F2F4F7] text-[#667085] enabled:hover:bg-brand-soft enabled:hover:text-brand-dark',
              '-ml-1 first:ml-0',
            )}
          >
            {done && <Check className="size-3.5" />}
            {labels[step]}
          </button>
        )
      })}
    </div>
  )
}
