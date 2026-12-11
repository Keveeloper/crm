import { TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Logo({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span
        className="grid flex-none place-items-center rounded-[9px] bg-[#22A04B] text-white"
        style={{ width: size, height: size }}
      >
        <TrendingUp className="size-[18px]" strokeWidth={2.2} />
      </span>
      <span className="text-lg font-extrabold tracking-tight">Ventas</span>
    </span>
  )
}
