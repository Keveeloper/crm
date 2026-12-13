import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { IsDateOnly } from '../../common/decorators/is-date-only.decorator.js';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import {
  BILLING_PERIODS,
  type BillingPeriod,
} from '../../products/product.entity.js';
import { QUOTE_STATUSES, type QuoteStatus } from '../quote.entity.js';

/** Con `productId`, lo que no se envíe se toma del producto. Sin él, `name` y `unitPrice` son obligatorios. */
export class QuoteItemDto {
  @IsOptional()
  @IsUUID()
  productId?: string | null;

  @OptionalNotNull()
  @IsString()
  @Length(1, 150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(999_999)
  quantity: number;

  /** Precio unitario sin IVA. */
  @OptionalNotNull()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999)
  unitPrice?: number;

  /** Por defecto el del producto, o pago único. */
  @OptionalNotNull()
  @IsIn(BILLING_PERIODS)
  billingPeriod?: BillingPeriod;

  /** Condición que sale en el PDF (ej. "Usuarios ilimitados"). */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  condition?: string | null;

  /** Descuento en porcentaje. */
  @OptionalNotNull()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  discountRate?: number;

  /** IVA en porcentaje. */
  @OptionalNotNull()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  taxRate?: number;
}

class QuoteFieldsDto {
  /** Por defecto la de la cuenta (null: precios base). Cambiarla no modifica las líneas ya guardadas. */
  @IsOptional()
  @IsUUID()
  priceBookId?: string | null;

  @IsOptional()
  @IsDateOnly()
  validUntil?: string | null;

  /** Notas y condiciones que salen en el PDF. */
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string | null;

  /** Lista completa de líneas (reemplaza las anteriores). */
  @OptionalNotNull()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items?: QuoteItemDto[];
}

export class CreateQuoteDto extends QuoteFieldsDto {
  @IsUUID()
  opportunityId: string;
}

export class UpdateQuoteDto extends QuoteFieldsDto {}

export class UpdateQuoteStatusDto {
  @IsIn(QUOTE_STATUSES)
  status: QuoteStatus;
}

export class QuotePdfQueryDto {
  @IsOptional()
  @IsUUID()
  templateId?: string;
}

export class ListQuotesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(QUOTE_STATUSES)
  status?: QuoteStatus;

  @IsOptional()
  @IsUUID()
  opportunityId?: string;
}
