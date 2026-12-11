import { Policy, type PolicyBefore } from '@nestjs/authorization';
import type { User } from '../../users/user.entity.js';
import {
  hasPermission,
  type Action,
  type AppModuleKey,
} from './permissions.js';

/**
 * Una sola política para todo el CRM: ¿el usuario puede hacer `action` en `module`?
 * Los administradores pueden todo.
 */
@Policy()
export class PermissionPolicy implements PolicyBefore<User> {
  before(user: User | null) {
    if (user?.role === 'admin') return true;
  }

  access(user: User | null, module: AppModuleKey, action: Action) {
    return !!user && hasPermission(user, module, action);
  }

  /** Solo administradores (lo resuelve `before`). */
  admin(_user: User | null) {
    return false;
  }
}
