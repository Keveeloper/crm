import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';

const toList = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.split(',').filter(Boolean) : value;

/**
 * `search` busca en los valores y en quién hizo el cambio. El historial guarda claves
 * (`stage`, `won`): quien muestra etiquetas envía en `fields` y `values` las claves
 * cuyas etiquetas coinciden con la búsqueda.
 */
export class ListHistoryQueryDto extends PaginationQueryDto {
  /** Campos separados por coma. */
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  fields?: string[];

  /** Valores exactos separados por coma. */
  @IsOptional()
  @Transform(toList)
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  values?: string[];
}
