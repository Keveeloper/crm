import type { AppModuleKey, Role } from '@/types/api'

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrador',
  sales: 'Ventas',
  support: 'Soporte',
  readonly: 'Solo lectura',
  custom: 'Personalizado',
  integration: 'Integración',
}

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: 'Acceso total, incluida la gestión de usuarios y permisos.',
  sales: 'Gestiona candidatos, cuentas, contactos, oportunidades, cotizaciones, tareas y calendario. Consulta el resto.',
  support: 'Gestiona casos, tareas y calendario. Consulta cuentas y contactos.',
  readonly: 'Puede ver todos los módulos de ventas sin modificar nada.',
  custom: 'Permisos definidos módulo por módulo.',
  integration: 'Usuario técnico de una API Key.',
}

const dateTime = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
const date = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' })

export const fmtDateTime = (value?: string | null) => (value ? dateTime.format(new Date(value)) : '—')
export const fmtDate = (value?: string | null) => (value ? date.format(new Date(value)) : '—')

/** Valor de <input type="datetime-local"> (hora local) a ISO, y viceversa. */
export const toIso = (local: string) => (local ? new Date(local).toISOString() : null)
export const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

/** Fecha sin hora (AAAA-MM-DD). Se lee en UTC para que no se corra un día. */
const day = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'UTC' })
export const fmtDay = (value?: string | null) => (value ? day.format(new Date(value)) : '—')

/** Pesos; los centavos solo aparecen si los hay. */
export const fmtMoney = (value: number | string) => {
  const n = Number(value) || 0
  const digits = Number.isInteger(n) ? 0 : 2
  return '$ ' + n.toLocaleString('es-CO', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export const initials = (name?: string) =>
  (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')

export const MODULE_LABELS: Record<AppModuleKey, string> = {
  dashboard: 'Inicio',
  tasks: 'Tareas',
  calendar: 'Calendario',
  calls: 'Llamadas',
  notes: 'Notas',
  leads: 'Candidatos',
  accounts: 'Cuentas',
  contacts: 'Contactos',
  opportunities: 'Oportunidades',
  quotes: 'Cotizaciones',
  products: 'Productos',
  pricebooks: 'Listas de precios',
  cases: 'Casos',
  users: 'Usuarios',
}

/** Porcentaje con coma decimal (12,5%). */
export const fmtPercent = (value: number) => `${value.toLocaleString('es-CO')}%`
