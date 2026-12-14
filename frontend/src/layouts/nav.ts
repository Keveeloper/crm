import {
  Building2,
  CalendarDays,
  CircleHelp,
  FileText,
  LayoutGrid,
  ListTodo,
  NotebookPen,
  Package,
  Phone,
  Tags,
  TrendingUp,
  User,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AppModuleKey } from '@/types/api'

export interface NavItem {
  module: AppModuleKey
  label: string
  to: string
  icon: LucideIcon
  iconClass: string
  /** Submenú donde va. Los del mismo grupo deben ir seguidos. */
  group?: string
}

/** Pestañas del header (las que el usuario puede ver). */
export const NAV_ITEMS: NavItem[] = [
  { module: 'dashboard', label: 'Inicio', to: '/', icon: LayoutGrid, iconClass: 'bg-[#E6EFF8] text-[#1F5C99]! dark:text-[#4493F8]!' },
  { module: 'tasks', label: 'Tareas', to: '/tasks', icon: ListTodo, group: 'Actividades', iconClass: 'bg-[#FFF4E5] text-[#B54708]! dark:text-[#E3A84A]!' },
  { module: 'notes', label: 'Notas', to: '/notes', icon: NotebookPen, group: 'Actividades', iconClass: 'bg-[#F4EEFF] text-[#7A3EE8]! dark:text-[#AB7DF8]!' },
  { module: 'calls', label: 'Llamadas', to: '/calls', icon: Phone, group: 'Actividades', iconClass: 'bg-[#E8F4FD] text-[#1A7BC4]! dark:text-[#58B4F5]!' },
  { module: 'calendar', label: 'Calendario', to: '/calendar', icon: CalendarDays, group: 'Actividades', iconClass: 'bg-[#E6F7F5] text-[#0E9384]! dark:text-[#39C5B5]!' },
  { module: 'leads', label: 'Candidatos', to: '/leads', icon: UserPlus, iconClass: 'bg-[#E6F7F5] text-[#0E9384]! dark:text-[#39C5B5]!' },
  { module: 'accounts', label: 'Cuentas', to: '/accounts', icon: Building2, iconClass: 'bg-[#E6EFF8] text-[#1F5C99]! dark:text-[#4493F8]!' },
  { module: 'contacts', label: 'Contactos', to: '/contacts', icon: User, iconClass: 'bg-[#F4EEFF] text-[#7A3EE8]! dark:text-[#AB7DF8]!' },
  { module: 'opportunities', label: 'Oportunidades', to: '/opportunities', icon: TrendingUp, iconClass: 'bg-[#FFF1E7] text-[#E0620B]! dark:text-[#F0883E]!' },
  { module: 'quotes', label: 'Cotizaciones', to: '/quotes', icon: FileText, iconClass: 'bg-[#E8F4FD] text-[#1A7BC4]! dark:text-[#58B4F5]!' },
  { module: 'products', label: 'Productos', to: '/products', icon: Package, iconClass: 'bg-[#FCEEFB] text-[#C11FB0]! dark:text-[#E57BD8]!' },
  { module: 'pricebooks', label: 'Precios', to: '/pricebooks', icon: Tags, iconClass: 'bg-[#E7F6EE] text-[#067647]! dark:text-[#3FB950]!' },
  { module: 'cases', label: 'Casos', to: '/cases', icon: CircleHelp, iconClass: 'bg-[#FEEDEF] text-[#E11D48]! dark:text-[#FF7B8A]!' },
]

export interface NavSection {
  group?: string
  items: NavItem[]
}

/** Junta los módulos de un mismo grupo. Si solo queda uno visible, va suelto: no necesita submenú. */
export function groupItems(items: NavItem[]): NavSection[] {
  const sections: NavSection[] = []
  for (const item of items) {
    const last = sections.at(-1)
    if (item.group && last?.group === item.group) last.items.push(item)
    else sections.push({ group: item.group, items: [item] })
  }
  return sections.map((s) => (s.items.length > 1 ? s : { items: s.items }))
}

export const isCurrent = ({ to }: NavItem, pathname: string) =>
  to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)

export const navTabClass = (active: boolean) =>
  cn(
    'h-9 rounded-lg px-3 text-sm leading-9 whitespace-nowrap transition-colors hover:bg-white/12',
    active ? 'bg-white/18 font-semibold text-white' : 'text-white/85',
  )
