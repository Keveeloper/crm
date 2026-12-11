import { ForbiddenException } from '@nestjs/common';
import type { User } from '../../users/user.entity.js';
import {
  hasPermission,
  type Action,
  type AppModuleKey,
} from './permissions.js';

/**
 * Para permisos que dependen de datos (ej. una actividad hereda los permisos
 * del registro al que está ligada): 403 si el usuario no puede.
 */
export function assertPermission(
  user: User,
  module: AppModuleKey,
  action: Action,
) {
  if (!hasPermission(user, module, action)) {
    throw new ForbiddenException('No tienes permiso para esta acción');
  }
}
