import { Injectable } from '@nestjs/common';
import { ActivityRecordsService } from '../activities/activity-records.service.js';
import type { ListLogsQueryDto } from '../activities/dto/list-logs-query.dto.js';
import type { CreateCallDto } from './dto/call.dto.js';

@Injectable()
export class CallsService extends ActivityRecordsService {
  protected readonly type = 'call';
  protected readonly notFound = 'Llamada no encontrada';

  findAll(query: ListLogsQueryDto) {
    return this.listLogs(query);
  }

  create(dto: CreateCallDto) {
    return this.activities.create({ ...dto, type: this.type });
  }
}
