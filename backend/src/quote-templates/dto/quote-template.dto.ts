import {
  ArrayUnique,
  Equals,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { IsImageDataUrl } from '../../common/decorators/is-image-data-url.decorator.js';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import {
  CLIENT_FIELDS,
  COMPANY_FIELDS,
  ITEM_COLUMNS,
  QUOTE_FIELDS,
  type ClientField,
  type CompanyField,
  type ItemColumn,
  type QuoteField,
} from '../quote-template.entity.js';

/** Diseño del PDF. Lo que no se envíe al crear toma el valor del diseño básico. */
export class QuoteDesignDto {
  @OptionalNotNull()
  @IsString()
  @Length(1, 60)
  title?: string;

  @OptionalNotNull()
  @Matches(/^#[0-9a-f]{6}$/i, {
    message: 'El color debe tener el formato #RRGGBB',
  })
  color?: string;

  /** Vacío: el logo de la empresa. */
  @IsOptional()
  @IsImageDataUrl()
  logo?: string | null;

  @OptionalNotNull()
  @IsArray()
  @ArrayUnique()
  @IsIn(COMPANY_FIELDS, { each: true })
  companyFields?: CompanyField[];

  @OptionalNotNull()
  @IsArray()
  @ArrayUnique()
  @IsIn(CLIENT_FIELDS, { each: true })
  clientFields?: ClientField[];

  @OptionalNotNull()
  @IsArray()
  @ArrayUnique()
  @IsIn(QUOTE_FIELDS, { each: true })
  quoteFields?: QuoteField[];

  @OptionalNotNull()
  @IsArray()
  @ArrayUnique()
  @IsIn(ITEM_COLUMNS, { each: true })
  itemColumns?: ItemColumn[];

  @OptionalNotNull()
  @IsBoolean()
  showNotes?: boolean;

  /** Firma del representante legal. */
  @IsOptional()
  @IsImageDataUrl()
  signature?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  signerName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  signerRole?: string | null;

  @OptionalNotNull()
  @IsBoolean()
  clientSignature?: boolean;
}

class QuoteTemplateFieldsDto extends QuoteDesignDto {
  /** Solo `true`: para cambiar la predeterminada se marca otra. */
  @OptionalNotNull()
  @Equals(true, {
    message: 'Para cambiar la plantilla predeterminada, marca otra',
  })
  isDefault?: true;
}

export class CreateQuoteTemplateDto extends QuoteTemplateFieldsDto {
  @IsString()
  @Length(2, 100)
  name: string;
}

export class UpdateQuoteTemplateDto extends QuoteTemplateFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 100)
  name?: string;
}
