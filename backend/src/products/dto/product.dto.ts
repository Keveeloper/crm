import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import {
  BILLING_PERIODS,
  PRODUCT_FAMILIES,
  type BillingPeriod,
  type ProductFamily,
} from '../product.entity.js';
import { ProposalDto } from './proposal.dto.js';

class ProductFieldsDto {
  @IsOptional()
  @IsString()
  @Length(1, 50)
  code?: string | null;

  @OptionalNotNull()
  @IsIn(PRODUCT_FAMILIES)
  family?: ProductFamily;

  /** IVA en porcentaje. Por defecto 19. */
  @OptionalNotNull()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  taxRate?: number;

  @OptionalNotNull()
  @IsIn(BILLING_PERIODS)
  billingPeriod?: BillingPeriod;

  @OptionalNotNull()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  /** Contenido comercial del PDF (null para quitarlo). */
  @IsOptional()
  @ValidateNested()
  @Type(() => ProposalDto)
  proposal?: ProposalDto | null;

  @IsOptional()
  @IsString()
  @Length(1, 100)
  externalId?: string | null;
}

export class CreateProductDto extends ProductFieldsDto {
  @IsString()
  @Length(2, 150)
  name: string;

  /** Precio de lista, sin IVA. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999)
  price: number;
}

export class UpdateProductDto extends ProductFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 150)
  name?: string;

  @OptionalNotNull()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999)
  price?: number;
}

export class ListProductsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(PRODUCT_FAMILIES)
  family?: ProductFamily;

  /** true: solo activos. */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  activeOnly?: boolean;
}
