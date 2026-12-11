import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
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
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';

class PriceBookFieldsDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @OptionalNotNull()
  @IsBoolean()
  isActive?: boolean;
}

export class CreatePriceBookDto extends PriceBookFieldsDto {
  @IsString()
  @Length(2, 150)
  name: string;
}

export class UpdatePriceBookDto extends PriceBookFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 150)
  name?: string;
}

export class PriceBookEntryDto {
  @IsUUID()
  productId: string;

  /** Precio sin IVA. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999)
  price: number;
}

export class ReplaceEntriesDto {
  /** Lista completa de precios (reemplaza la anterior). */
  @IsArray()
  @ArrayMaxSize(500)
  @ArrayUnique((entry: PriceBookEntryDto) => entry?.productId, {
    message: 'Hay un producto repetido en la lista',
  })
  @ValidateNested({ each: true })
  @Type(() => PriceBookEntryDto)
  entries: PriceBookEntryDto[];
}

export class ListPriceBooksQueryDto extends PaginationQueryDto {
  /** true: solo activas. */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  activeOnly?: boolean;
}
