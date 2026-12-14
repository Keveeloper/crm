/**
 * Permisos por módulo (ver / editar / eliminar), igual que en la demo.
 * Cada usuario guarda su mapa de permisos; el rol solo define el punto de partida.
 */
export const APP_MODULES = [
  'dashboard',
  'tasks',
  'calendar',
  'calls',
  'notes',
  'leads',
  'accounts',
  'contacts',
  'opportunities',
  'quotes',
  'products',
  'pricebooks',
  'cases',
  'users',
] as const;
export type AppModuleKey = (typeof APP_MODULES)[number];

export const ACTIONS = ['view', 'edit', 'delete'] as const;
export type Action = (typeof ACTIONS)[number];

export type ModulePermission = Record<Action, boolean>;
export type Permissions = Partial<Record<AppModuleKey, ModulePermission>>;

export const ROLES = [
  'admin',
  'sales',
  'support',
  'readonly',
  'custom',
  'integration',
] as const;
export type Role = (typeof ROLES)[number];

const p = (view: boolean, edit: boolean, del: boolean): ModulePermission => ({
  view,
  edit,
  delete: del,
});

const SALES_MODULES: AppModuleKey[] = [
  'leads',
  'accounts',
  'contacts',
  'opportunities',
  'quotes',
];
/** Trabajo del día a día: cada quien maneja lo suyo por completo. */
const PERSONAL_MODULES: AppModuleKey[] = [
  'tasks',
  'calendar',
  'calls',
  'notes',
];
const INTEGRATION_MODULES: AppModuleKey[] = [
  ...SALES_MODULES,
  ...PERSONAL_MODULES,
  'products',
  'cases',
];

/** Permisos iniciales de cada rol. `custom` parte de solo lectura y se ajusta a mano. */
export function permissionsForRole(role: Role): Permissions {
  const result: Permissions = {};
  for (const module of APP_MODULES) {
    switch (role) {
      case 'admin':
        result[module] = p(true, true, true);
        break;
      case 'sales':
        result[module] = SALES_MODULES.includes(module)
          ? p(true, true, false)
          : PERSONAL_MODULES.includes(module)
            ? p(true, true, true)
            : module === 'users'
              ? p(false, false, false)
              : p(true, false, false);
        break;
      case 'support':
        result[module] =
          module === 'cases' || PERSONAL_MODULES.includes(module)
            ? p(true, true, true)
            : ['dashboard', 'accounts', 'contacts'].includes(module)
              ? p(true, false, false)
              : p(false, false, false);
        break;
      case 'integration':
        result[module] = INTEGRATION_MODULES.includes(module)
          ? p(true, true, false)
          : p(false, false, false);
        break;
      default: // readonly, custom
        result[module] =
          module === 'users' ? p(false, false, false) : p(true, false, false);
    }
  }
  return result;
}

export function hasPermission(
  user: { role: Role; permissions: Permissions },
  module: AppModuleKey,
  action: Action,
): boolean {
  if (user.role === 'admin') return true;
  return user.permissions?.[module]?.[action] === true;
}
