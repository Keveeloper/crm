import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { LeadFieldsDto } from './lead-fields.dto.js';

export class UpdateLeadDto extends LeadFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  externalId?: string | null;
}

/** Cuerpo de PUT /leads/by-external-id/:externalId (el externalId va en la URL). */
export class UpsertLeadDto extends LeadFieldsDto {
  @IsString()
  @Length(2, 150)
  name: string;
}
