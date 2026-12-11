import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import {
  CASE_ORIGINS,
  CASE_PRIORITIES,
  CASE_STATUSES,
  CASE_TYPES,
  type CaseOrigin,
  type CasePriority,
  type CaseStatus,
  type CaseType,
} from '../case.entity.js';

class CaseFieldsDto {
  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  description?: string | null;

  @OptionalNotNull()
  @IsIn(CASE_STATUSES)
  status?: CaseStatus;

  @OptionalNotNull()
  @IsIn(CASE_PRIORITIES)
  priority?: CasePriority;

  @OptionalNotNull()
  @IsIn(CASE_TYPES)
  type?: CaseType;

  @OptionalNotNull()
  @IsIn(CASE_ORIGINS)
  origin?: CaseOrigin;

  @IsOptional()
  @IsUUID()
  accountId?: string | null;

  /** Debe ser un contacto de la misma cuenta. */
  @IsOptional()
  @IsUUID()
  contactId?: string | null;

  @IsOptional()
  @IsUUID()
  ownerId?: string | null;

  /** Cómo se resolvió. */
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  resolution?: string | null;

  /** Id en el sistema externo (ej. el ticket del SaaS). */
  @IsOptional()
  @IsString()
  @Length(1, 100)
  externalId?: string | null;
}

export class CreateCaseDto extends CaseFieldsDto {
  @IsString()
  @Length(2, 200)
  subject: string;
}

export class UpdateCaseDto extends CaseFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 200)
  subject?: string;
}

export class ListCasesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(CASE_STATUSES)
  status?: CaseStatus;

  /** true: todos menos los cerrados. */
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  openOnly?: boolean;

  @IsOptional()
  @IsIn(CASE_PRIORITIES)
  priority?: CasePriority;

  @IsOptional()
  @IsUUID()
  accountId?: string;

  @IsOptional()
  @IsUUID()
  contactId?: string;

  /** Un id de usuario, `me` o `none` (sin asignar). */
  @IsOptional()
  @IsString()
  ownerId?: string;
}
