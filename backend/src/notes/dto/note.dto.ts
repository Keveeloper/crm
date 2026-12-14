import {
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';
import {
  RELATED_TYPES,
  type RelatedType,
} from '../../common/database/related-record.js';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';

class NoteFieldsDto {
  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  description?: string | null;

  /** Registro relacionado (opcional). `relatedType` y `relatedId` van juntos. */
  @IsOptional()
  @IsIn(RELATED_TYPES)
  relatedType?: RelatedType | null;

  @IsOptional()
  @IsUUID()
  relatedId?: string | null;
}

export class CreateNoteDto extends NoteFieldsDto {
  /** Título de la nota. */
  @IsString()
  @Length(1, 200)
  subject: string;
}

export class UpdateNoteDto extends NoteFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(1, 200)
  subject?: string;
}
