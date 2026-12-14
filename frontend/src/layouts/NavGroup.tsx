import { ChevronDown } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { NavIcon } from './NavIcon'
import { isCurrent, navTabClass, type NavItem } from './nav'

/** Pestaña del header que abre un submenú con varios módulos. */
export function NavGroup({ label, items }: { label: string; items: NavItem[] }) {
  const { pathname } = useLocation()
  const current = items.find((item) => isCurrent(item, pathname))

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(navTabClass(!!current), 'group flex flex-none items-center gap-1 data-[state=open]:bg-white/18')}>
        {label}
        <ChevronDown className="size-3.5 transition-transform group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56 rounded-[14px] p-1.5">
        {items.map((item) => (
          <DropdownMenuItem
            key={item.to}
            asChild
            // text-current: al enfocar, cada icono conserva el color de su módulo.
            className={cn(
              'cursor-pointer gap-3 rounded-[10px] px-2.5 py-2 not-data-[variant=destructive]:focus:**:text-current',
              item === current && 'bg-brand-soft font-semibold',
            )}
          >
            <NavLink to={item.to}>
              <NavIcon item={item} />
              {item.label}
            </NavLink>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
