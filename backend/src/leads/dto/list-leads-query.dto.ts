import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  type LeadSource,
  type LeadStatus,
} from '../lead.entity.js';

export class ListLeadsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(LEAD_STATUSES)
  status?: LeadStatus;

  @IsOptional()
  @IsIn(LEAD_SOURCES)
  source?: LeadSource;

  /** Un id de usuario, `me` (mis candidatos) o `none` (sin asignar). */
  @IsOptional()
  @IsString()
  ownerId?: string;

  /** Por defecto no se listan los convertidos (salvo que se filtre por ese estado). */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  includeConverted?: boolean;
}

export class CreateLeadQueryDto {
  /** true: crear aunque existan posibles duplicados (mismo NIT o correo). */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  allowDuplicates?: boolean;
}
