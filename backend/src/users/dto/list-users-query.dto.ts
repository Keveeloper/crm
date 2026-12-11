import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination.dto.js';
import type { UserType } from '../user.entity.js';

export class ListUsersQueryDto extends PaginationQueryDto {
  /** Por defecto lista solo personas (`standard`). */
  @IsOptional()
  @IsIn(['standard', 'integration'])
  type?: UserType;
}
