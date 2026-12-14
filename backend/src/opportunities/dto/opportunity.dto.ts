import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { IsDateOnly } from '../../common/decorators/is-date-only.decorator.js';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import {
  OPPORTUNITY_STAGES,
  OPPORTUNITY_TYPES,
  type OpportunityStage,
  type OpportunityType,
} from '../opportunity.entity.js';

class OpportunityFieldsDto {
  /** Debe ser un contacto de la misma cuenta. */
  @IsOptional()
  @IsUUID()
  contactId?: string | null;

  @OptionalNotNull()
  @IsIn(OPPORTUNITY_TYPES)
  type?: OpportunityType;

  @OptionalNotNull()
  @IsIn(OPPORTUNITY_STAGES)
  stage?: OpportunityStage;

  /** Por defecto, la de la etapa. Ganada siempre es 100 y Perdida 0. */
  @OptionalNotNull()
  @IsInt()
  @Min(0)
  @Max(100)
  probability?: number;

  /** Valor sin IVA. Con una cotización sincronizada no se puede cambiar: lo define ella. */
  @OptionalNotNull()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(99_999_999_999)
  amount?: number;

  /** Fecha estimada de cierre (AAAA-MM-DD). */
  @IsOptional()
  @IsDateOnly()
  closeDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  lostReason?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string | null;

  @IsOptional()
  @IsUUID()
  ownerId?: string | null;

  /** Id en el sistema externo (ej. id del pago en el SaaS). */
  @IsOptional()
  @IsString()
  @Length(1, 100)
  externalId?: string | null;
}

export class CreateOpportunityDto extends OpportunityFieldsDto {
  @IsString()
  @Length(2, 150)
  name: string;

  @IsUUID()
  accountId: string;
}

export class UpdateOpportunityDto extends OpportunityFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 150)
  name?: string;

  @OptionalNotNull()
  @IsUUID()
  accountId?: string;
}

export class ListOpportunitiesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(OPPORTUNITY_STAGES)
  stage?: OpportunityStage;

  @IsOptional()
  @IsIn(OPPORTUNITY_TYPES)
  type?: OpportunityType;

  @IsOptional()
  @IsUUID()
  accountId?: string;

  /** Un id de usuario o `me`. */
  @IsOptional()
  @IsString()
  ownerId?: string;

  /** Id exacto en el sistema externo. */
  @IsOptional()
  @IsString()
  @Length(1, 100)
  externalId?: string;

  /** Cierre estimado desde / hasta, incluidos (AAAA-MM-DD). */
  @IsOptional()
  @IsDateOnly()
  closeFrom?: string;

  @IsOptional()
  @IsDateOnly()
  closeTo?: string;
}
