import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';

/** Enviar la cotización por correo al cliente, con su PDF adjunto. */
export class SendQuoteDto {
  /** Correos del cliente (hasta 5). */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @IsEmail({}, { each: true })
  @Transform(({ value }: { value: unknown }) =>
    Array.isArray(value)
      ? value.map((v) => (typeof v === 'string' ? v.trim().toLowerCase() : v))
      : value,
  )
  to: string[];

  @IsString()
  @Length(1, 150)
  subject: string;

  @IsString()
  @Length(1, 5000)
  message: string;

  /** Plantilla del PDF; sin ella, la predeterminada. */
  @IsOptional()
  @IsUUID()
  templateId?: string;

  /** Enviar una copia oculta a quien la envía. */
  @IsOptional()
  @IsBoolean()
  copyMe?: boolean;
}
