import { IsBoolean, IsIn, IsOptional, IsUUID } from 'class-validator';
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

  /** Solo administradores: convertir aunque falten documentos aprobados. */
  @IsOptional()
  @IsBoolean()
  skipDocumentCheck?: boolean;
}
