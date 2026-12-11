import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { PermissionPolicy } from '../common/permissions/permission.policy.js';
import type { AppModuleKey } from '../common/permissions/permissions.js';
import { HistoryService } from './history.service.js';

@ApiTags('Historial')
@ApiBearerAuth()
@Controller('history')
export class HistoryController {
  constructor(private readonly history: HistoryService) {}

  /** Historial de un registro. Quien puede ver el módulo puede ver su historial. */
  @Get(':entityType/:recordId')
  @Can(PermissionPolicy, 'access', (ctx) => [
    ctx.switchToHttp().getRequest<{ params: { entityType: AppModuleKey } }>()
      .params.entityType,
    'view',
  ])
  list(
    @Param('entityType') entityType: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.history.list(entityType, recordId, query);
  }
}
