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
import type { AppModuleKey } from '@/types/api'

export interface NavItem {
  module: AppModuleKey
  label: string
  to: string
  icon: LucideIcon
  iconClass: string
}

/** Pestañas del header (las que el usuario puede ver). */
export const NAV_ITEMS: NavItem[] = [
  { module: 'dashboard', label: 'Inicio', to: '/', icon: LayoutGrid, iconClass: 'bg-[#E6EFF8] text-[#1F5C99]' },
  { module: 'tasks', label: 'Tareas', to: '/tasks', icon: ListTodo, iconClass: 'bg-[#FFF4E5] text-[#B54708]' },
  { module: 'calendar', label: 'Calendario', to: '/calendar', icon: CalendarDays, iconClass: 'bg-[#E6F7F5] text-[#0E9384]' },
  { module: 'calls', label: 'Llamadas', to: '/calls', icon: Phone, iconClass: 'bg-[#E8F4FD] text-[#1A7BC4]' },
  { module: 'notes', label: 'Notas', to: '/notes', icon: NotebookPen, iconClass: 'bg-[#F4EEFF] text-[#7A3EE8]' },
  { module: 'leads', label: 'Candidatos', to: '/leads', icon: UserPlus, iconClass: 'bg-[#E6F7F5] text-[#0E9384]' },
  { module: 'accounts', label: 'Cuentas', to: '/accounts', icon: Building2, iconClass: 'bg-[#E6EFF8] text-[#1F5C99]' },
  { module: 'contacts', label: 'Contactos', to: '/contacts', icon: User, iconClass: 'bg-[#F4EEFF] text-[#7A3EE8]' },
  { module: 'opportunities', label: 'Oportunidades', to: '/opportunities', icon: TrendingUp, iconClass: 'bg-[#FFF1E7] text-[#E0620B]' },
  { module: 'quotes', label: 'Cotizaciones', to: '/quotes', icon: FileText, iconClass: 'bg-[#E8F4FD] text-[#1A7BC4]' },
  { module: 'products', label: 'Productos', to: '/products', icon: Package, iconClass: 'bg-[#FCEEFB] text-[#C11FB0]' },
  { module: 'pricebooks', label: 'Precios', to: '/pricebooks', icon: Tags, iconClass: 'bg-[#E7F6EE] text-[#067647]' },
  { module: 'cases', label: 'Casos', to: '/cases', icon: CircleHelp, iconClass: 'bg-[#FEEDEF] text-[#E11D48]' },
]
