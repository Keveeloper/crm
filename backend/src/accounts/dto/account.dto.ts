import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
  Length,
  MaxLength,
} from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import { TAX_ID_TYPES, type TaxIdType } from '../../common/tax-id.js';
import {
  ACCOUNT_TYPES,
  INDUSTRIES,
  type AccountType,
  type Industry,
} from '../account.entity.js';

/** Campos opcionales de una cuenta (enviar `null` los borra). */
class AccountFieldsDto {
  @OptionalNotNull()
  @IsIn(ACCOUNT_TYPES)
  type?: AccountType;

  @IsOptional()
  @IsIn(INDUSTRIES)
  industry?: Industry | null;

  /** Tipo de documento: se imprime antes del número. */
  @OptionalNotNull()
  @IsIn(TAX_ID_TYPES)
  taxIdType?: TaxIdType;

  /** Número del documento. */
  @IsOptional()
  @IsString()
  @MaxLength(30)
  taxId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string | null;

  @IsOptional()
  @IsEmail()
  @MaxLength(180)
  email?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  driveFolderUrl?: string | null;

  @IsOptional()
  @IsUUID()
  ownerId?: string | null;

  /** Lista de precios de sus cotizaciones (null: precios base). */
  @IsOptional()
  @IsUUID()
  priceBookId?: string | null;

  /** Id de la empresa en el sistema externo (ej. el SaaS). */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  externalId?: string | null;
}

export class CreateAccountDto extends AccountFieldsDto {
  @IsString()
  @Length(2, 150)
  name: string;
}

export class UpdateAccountDto extends AccountFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 150)
  name?: string;
}

export class ListAccountsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(ACCOUNT_TYPES)
  type?: AccountType;

  /** Un id de usuario o `me`. */
  @IsOptional()
  @IsString()
  ownerId?: string;
}

export class AllowDuplicatesQueryDto {
  /** true: crear aunque exista otra con el mismo NIT o nombre. */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  allowDuplicates?: boolean;
}
