import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import {
  RELATED_TYPES,
  type RelatedType,
} from '../../common/database/related-record.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';

/** Filtros de llamadas y notas. */
export class ListLogsQueryDto extends PaginationQueryDto {
  /** Solo las ligadas a este tipo de registro. */
  @IsOptional()
  @IsIn(RELATED_TYPES)
  relatedType?: RelatedType;

  /** true: las que registré o tengo asignadas. */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  mine?: boolean;
}
