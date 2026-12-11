import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';

export class UpdateOrganizationDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 150)
  name?: string;

  /** NIT u otro identificador tributario. */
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

  /** Logo como data URL PNG o JPEG (máx. ~65 KB; el front lo reduce antes de enviarlo). */
  @IsOptional()
  @IsString()
  @MaxLength(90_000, { message: 'El logo es muy pesado' })
  @Matches(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/, {
    message: 'El logo debe ser una imagen PNG o JPEG',
  })
  logo?: string | null;

  /** Condiciones que se proponen en cada cotización nueva. */
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  quoteTerms?: string | null;
}
