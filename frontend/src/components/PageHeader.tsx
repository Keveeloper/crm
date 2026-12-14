import type { ReactNode } from 'react'

export function PageHeader({ kicker, title, actions }: { kicker: string; title: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-muted-foreground">{kicker}</div>
        <h1 className="mt-0.5 text-[clamp(22px,3vw,28px)] leading-tight font-bold tracking-[-0.02em] break-words">
          {title}
        </h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** Tarjeta blanca con título, como las secciones de la demo. */
export function Section({
  title,
  aside,
  children,
  className = '',
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(16,24,40,.04)] ${className}`}
    >
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="text-base font-bold tracking-[-0.01em]">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

const TAG_STYLES = {
  blue: 'bg-brand-soft text-brand-dark',
  green: 'bg-success-soft text-success',
  orange: 'bg-warning-soft text-warning',
  gray: 'bg-secondary text-[#667085] dark:text-muted-foreground',
  red: 'bg-[#FEECEB] dark:bg-destructive/15 text-destructive',
}

export function Tag({ color = 'blue', children }: { color?: keyof typeof TAG_STYLES; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-[3px] text-xs font-semibold whitespace-nowrap ${TAG_STYLES[color]}`}
    >
      {children}
    </span>
  )
}
