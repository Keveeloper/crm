import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'

/** Label + control + mensaje de error, con el estilo de la demo. */
export function FormField({
  label,
  htmlFor,
  error,
  children,
  action,
}: {
  label: string
  htmlFor?: string
  error?: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={htmlFor} className="text-[13px] font-semibold text-strong">
          {label}
        </Label>
        {action}
      </div>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return <div className="rounded-[10px] bg-[#FEF3F2] dark:bg-destructive/15 px-3 py-2.5 text-[13px] text-destructive">{message}</div>
}
