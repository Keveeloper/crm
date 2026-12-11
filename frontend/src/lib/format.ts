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
  sales: 'Gestiona candidatos, cuentas, contactos, oportunidades y cotizaciones. Consulta el resto.',
  support: 'Gestiona casos. Consulta cuentas y contactos.',
  readonly: 'Puede ver todos los módulos de ventas sin modificar nada.',
  custom: 'Permisos definidos módulo por módulo.',
  integration: 'Usuario técnico de una API Key.',
}

const dateTime = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
const date = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' })

export const fmtDateTime = (value?: string | null) => (value ? dateTime.format(new Date(value)) : '—')
export const fmtDate = (value?: string | null) => (value ? date.format(new Date(value)) : '—')

export const fmtMoney = (value: number | string) =>
  '$ ' + Math.round(Number(value) || 0).toLocaleString('es-CO')

export const initials = (name?: string) =>
  (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')

export const MODULE_LABELS: Record<AppModuleKey, string> = {
  dashboard: 'Inicio',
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
