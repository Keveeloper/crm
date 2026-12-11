import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';

/** Campos opcionales de un contacto (enviar `null` los borra). */
class ContactFieldsDto {
  /** Cargo. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  title?: string | null;

  @IsOptional()
  @IsEmail()
  @MaxLength(180)
  email?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string | null;

  /** Marcarlo como principal quita la marca a los demás contactos de la cuenta. */
  @OptionalNotNull()
  @IsBoolean()
  isPrimary?: boolean;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  externalId?: string | null;
}

export class CreateContactDto extends ContactFieldsDto {
  @IsUUID()
  accountId: string;

  @IsString()
  @Length(2, 150)
  name: string;
}

export class UpdateContactDto extends ContactFieldsDto {
  /** Mover el contacto a otra cuenta. */
  @OptionalNotNull()
  @IsUUID()
  accountId?: string;

  @OptionalNotNull()
  @IsString()
  @Length(2, 150)
  name?: string;
}

export class ListContactsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  accountId?: string;
}
