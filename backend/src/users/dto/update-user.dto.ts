import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsObject,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import type {
  Permissions,
  Role,
} from '../../common/permissions/permissions.js';
import { USER_ROLES } from './create-user.dto.js';

export class UpdateUserDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 120)
  name?: string;

  @OptionalNotNull()
  @IsEmail()
  @MaxLength(180)
  email?: string;

  /** Cambiar el rol reinicia los permisos a los del rol (salvo `custom`). */
  @OptionalNotNull()
  @IsIn(USER_ROLES)
  role?: Role;

  /** Cambiar permisos a mano convierte el rol en `custom`, como en la demo. */
  @OptionalNotNull()
  @IsObject()
  permissions?: Permissions;

  @OptionalNotNull()
  @IsBoolean()
  isActive?: boolean;

  /** Pedir passkey después de la contraseña. Solo administradores. */
  @OptionalNotNull()
  @IsBoolean()
  passkeyRequired?: boolean;
}
