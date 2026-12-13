import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { IsImageDataUrl } from '../../common/decorators/is-image-data-url.decorator.js';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { TAX_ID_TYPES, type TaxIdType } from '../../common/tax-id.js';

export class UpdateOrganizationDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 150)
  name?: string;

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
  address?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string | null;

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
  website?: string | null;

  @IsOptional()
  @IsImageDataUrl()
  logo?: string | null;

  /** Condiciones que se proponen en cada cotización nueva. */
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  quoteTerms?: string | null;
}
