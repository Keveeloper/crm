import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import {
  RELATED_TYPES,
  type RelatedType,
} from '../../common/database/related-record.js';
import { ACTIVITY_TYPES, type ActivityType } from '../activity.entity.js';

export class ActivityFieldsDto {
  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  description?: string | null;

  /** Fecha límite (tarea) o inicio (reunión / llamada), ISO 8601. */
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  dueAt?: Date | null;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endAt?: Date | null;

  /** Lugar o enlace de la reunión. */
  @IsOptional()
  @IsString()
  @MaxLength(255)
  location?: string | null;

  /** Por defecto, quien la crea. */
  @IsOptional()
  @IsUUID()
  assignedToId?: string | null;
}

export class CreateActivityDto extends ActivityFieldsDto {
  @IsIn(ACTIVITY_TYPES)
  type: ActivityType;

  @IsString()
  @Length(1, 200)
  subject: string;

  @IsIn(RELATED_TYPES)
  relatedType: RelatedType;

  @IsUUID()
  relatedId: string;

  /** Registrar una tarea ya completada (las llamadas y notas se guardan completadas). */
  @IsOptional()
  @IsBoolean()
  completed?: boolean;
}

export class UpdateActivityDto extends ActivityFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(1, 200)
  subject?: string;

  /** Marcar / desmarcar la tarea como completada. */
  @OptionalNotNull()
  @IsBoolean()
  completed?: boolean;
}

export class ListActivitiesQueryDto {
  @IsIn(RELATED_TYPES)
  relatedType: RelatedType;

  @IsUUID()
  relatedId: string;
}
