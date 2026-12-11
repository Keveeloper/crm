import { Can } from '@nestjs/authorization';
import { PermissionPolicy } from './permission.policy.js';
import type { Action, AppModuleKey } from './permissions.js';

/** `@RequirePermission('users', 'edit')` en un controlador o un endpoint. */
export const RequirePermission = (module: AppModuleKey, action: Action) =>
  Can(PermissionPolicy, 'access', () => [module, action] as const);

/** Solo administradores. */
export const AdminOnly = () => Can(PermissionPolicy, 'admin');
