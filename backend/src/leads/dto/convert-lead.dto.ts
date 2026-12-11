import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import {
  ACCOUNT_TYPES,
  type AccountType,
} from '../../accounts/account.entity.js';

export class ConvertLeadDto {
  /** Asociar el contacto a una cuenta que ya existe en vez de crear una nueva. */
  @IsOptional()
  @IsUUID()
  existingAccountId?: string;

  /** Tipo de la cuenta nueva. Por defecto `customer`. */
  @IsOptional()
  @IsIn(ACCOUNT_TYPES)
  accountType?: AccountType;

  /** Si se envía, también se crea una oportunidad con este nombre. */
  @IsOptional()
  @IsString()
  @Length(2, 150)
  opportunityName?: string;

  /** Solo administradores: convertir aunque falten documentos aprobados. */
  @IsOptional()
  @IsBoolean()
  skipDocumentCheck?: boolean;
}
