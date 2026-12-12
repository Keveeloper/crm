import { OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsDate,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { ActivityFieldsDto } from '../../activities/dto/activity.dto.js';
import {
  RELATED_TYPES,
  type RelatedType,
} from '../../common/database/related-record.js';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';

/** El inicio y el responsable no pueden quedar vacíos, a diferencia de las demás actividades. */
class EventFieldsDto extends OmitType(ActivityFieldsDto, [
  'dueAt',
  'assignedToId',
] as const) {
  /** De quién es el calendario. Por defecto, de quien lo crea. */
  @OptionalNotNull()
  @IsUUID()
  assignedToId?: string;

  /** Registro relacionado (opcional). `relatedType` y `relatedId` van juntos. */
  @IsOptional()
  @IsIn(RELATED_TYPES)
  relatedType?: RelatedType | null;

  @IsOptional()
  @IsUUID()
  relatedId?: string | null;
}

export class CreateEventDto extends EventFieldsDto {
  @IsString()
  @Length(1, 200)
  subject: string;

  /** Inicio. Si no se envía `endAt`, dura una hora. */
  @Type(() => Date)
  @IsDate()
  dueAt: Date;
}

export class UpdateEventDto extends EventFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(1, 200)
  subject?: string;

  /** Al mover solo el inicio, el evento conserva su duración. */
  @OptionalNotNull()
  @Type(() => Date)
  @IsDate()
  dueAt?: Date;
}

export class CalendarRangeDto {
  @Type(() => Date)
  @IsDate()
  from: Date;

  @Type(() => Date)
  @IsDate()
  to: Date;
}

export class ShareCalendarDto {
  /** Usuarios que pueden ver mi calendario (reemplaza la lista anterior). */
  @IsArray()
  @ArrayMaxSize(200)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  userIds: string[];
}
