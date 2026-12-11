import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { LeadFieldsDto } from './lead-fields.dto.js';

export class CreateLeadDto extends LeadFieldsDto {
  /** Nombre de la persona de contacto. */
  @IsString()
  @Length(2, 150)
  name: string;

  /** Id del candidato en el sistema externo (para no duplicarlo). */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  externalId?: string | null;
}
