import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
  MaxLength,
} from 'class-validator';
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  type LeadSource,
  type LeadStatus,
} from '../lead.entity.js';

/** Estados que se pueden poner a mano ('converted' solo se logra convirtiendo). */
export const EDITABLE_LEAD_STATUSES = LEAD_STATUSES.filter(
  (s) => s !== 'converted',
);

/** Campos opcionales de un candidato (enviar `null` los borra). */
export class LeadFieldsDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  company?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  title?: string | null;

  @IsOptional()
  @IsEmail()
  @MaxLength(180)
  email?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string | null;

  /** NIT. */
  @IsOptional()
  @IsString()
  @MaxLength(30)
  taxId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string | null;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  driveFolderUrl?: string | null;

  @IsOptional()
  @IsUUID()
  ownerId?: string | null;

  @IsOptional()
  @IsIn(EDITABLE_LEAD_STATUSES)
  status?: LeadStatus;

  @IsOptional()
  @IsIn(LEAD_SOURCES)
  source?: LeadSource;
}
