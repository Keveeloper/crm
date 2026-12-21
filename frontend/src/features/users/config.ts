import { fmtDateTime, MODULE_LABELS, ROLE_LABELS } from '@/lib/format'
import type { Action, AppModuleKey, Permissions, Role } from '@/types/api'

export const USER_FIELD_LABELS: Record<string, string> = {
  name: 'Nombre',
  email: 'Correo',
  role: 'Rol',
  permissions: 'Permisos',
  isActive: 'Activo',
  passkeyRequired: 'Passkey obligatoria',
  passwordSetAt: 'Contraseña creada',
}

export function formatUserHistory(field: string, value: string | null) {
  if (value === null) return field === 'passwordSetAt' ? 'Pendiente' : null
  if (field === 'passwordSetAt') return fmtDateTime(value)
  if (field === 'role') return ROLE_LABELS[value as Role] ?? value
  if (field === 'isActive' || field === 'passkeyRequired') return value === 'true' ? 'Sí' : 'No'
  if (field === 'permissions') {
    // Resumen legible: en qué módulos puede editar y eliminar.
    const perms = JSON.parse(value) as Permissions
    const list = (action: Action) =>
      Object.entries(perms)
        .filter(([, p]) => p?.[action])
        .map(([m]) => MODULE_LABELS[m as AppModuleKey])
        .join(', ') || 'ninguno'
    return `Edita: ${list('edit')} · Elimina: ${list('delete')}`
  }
  return value
}
