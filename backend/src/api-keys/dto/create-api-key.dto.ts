import { IsDateString, IsOptional, IsString, Length } from 'class-validator';

export class CreateApiKeyDto {
  /** Nombre de la integración, ej. "SaaS Logístico". También será el nombre de su usuario. */
  @IsString()
  @Length(2, 120)
  name: string;

  /** Fecha de vencimiento opcional (ISO 8601). Sin fecha, no vence. */
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
