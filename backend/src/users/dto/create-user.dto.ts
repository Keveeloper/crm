import {
  IsEmail,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import {
  ROLES,
  type Permissions,
  type Role,
} from '../../common/permissions/permissions.js';

/** Roles que se pueden asignar a una persona (el de integración es solo para API Keys). */
export const USER_ROLES = ROLES.filter((role) => role !== 'integration');

export class CreateUserDto {
  @IsString()
  @Length(2, 120)
  name: string;

  @IsEmail()
  @MaxLength(180)
  email: string;

  /** Opcional: sin contraseña, el usuario recibe un correo para crearla (lo normal). */
  @IsOptional()
  @IsString()
  @Length(8, 100)
  password?: string;

  @IsIn(USER_ROLES)
  role: Role;

  /** Solo se usa con el rol `custom`; los demás roles toman sus permisos por defecto. */
  @IsOptional()
  @IsObject()
  permissions?: Permissions;
}
