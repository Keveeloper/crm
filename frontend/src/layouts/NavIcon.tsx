import { cn } from '@/lib/utils'
import type { NavItem } from './nav'

export function NavIcon({ item: { icon: Icon, iconClass } }: { item: NavItem }) {
  return (
    <span className={cn('grid size-8 flex-none place-items-center rounded-lg', iconClass)}>
      <Icon className="size-4" />
    </span>
  )
}
