import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { ActivityFieldsDto } from '../../activities/dto/activity.dto.js';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from '../../activities/activity.entity.js';
import {
  RELATED_TYPES,
  type RelatedType,
} from '../../common/database/related-record.js';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';

class TaskFieldsDto extends ActivityFieldsDto {
  @OptionalNotNull()
  @IsIn(TASK_STATUSES)
  status?: TaskStatus;

  @OptionalNotNull()
  @IsIn(TASK_PRIORITIES)
  priority?: TaskPriority;

  /** Registro relacionado (opcional). `relatedType` y `relatedId` van juntos. */
  @IsOptional()
  @IsIn(RELATED_TYPES)
  relatedType?: RelatedType | null;

  @IsOptional()
  @IsUUID()
  relatedId?: string | null;
}

export class CreateTaskDto extends TaskFieldsDto {
  @IsString()
  @Length(1, 200)
  subject: string;
}

export class UpdateTaskDto extends TaskFieldsDto {
  @OptionalNotNull()
  @IsString()
  @Length(1, 200)
  subject?: string;
}

const toBoolean = () =>
  Transform(({ value }) => value === true || value === 'true');

export class ListTasksQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(TASK_STATUSES)
  status?: TaskStatus;

  /** true: todas menos las completadas. */
  @IsOptional()
  @toBoolean()
  @IsBoolean()
  openOnly?: boolean;

  /** true: sin completar y con la fecha límite vencida. */
  @IsOptional()
  @toBoolean()
  @IsBoolean()
  overdue?: boolean;

  @IsOptional()
  @IsIn(TASK_PRIORITIES)
  priority?: TaskPriority;

  /** Un id de usuario, `me` o `none` (sin asignar). */
  @IsOptional()
  @IsString()
  assignedToId?: string;
}
