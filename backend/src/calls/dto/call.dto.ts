import { OmitType } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { ActivityFieldsDto } from '../../activities/dto/activity.dto.js';
import {
  RELATED_TYPES,
  type RelatedType,
} from '../../common/database/related-record.js';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';

/** `dueAt` es cuándo fue la llamada y `assignedToId`, quién la hizo. */
class CallFieldsDto extends OmitType(ActivityFieldsDto, [
  'endAt',
  'location',
] as const) {
  /** Registro relacionado (opcional). `relatedType` y `relatedId` van juntos. */
  @IsOptional()
  @IsIn(RELATED_TYPES)
  relatedType?: RelatedType | null;

  @IsOptional()
  @IsUUID()
  relatedId?: string | null;
}

export class CreateCallDto extends CallFieldsDto {
  @IsString()
  @Length(1, 200)
  subject: string;
}

export class UpdateCallDto extends CallFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(1, 200)
  subject?: string;
}
