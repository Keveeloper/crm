import { Injectable } from '@nestjs/common';
import { ActivityRecordsService } from '../activities/activity-records.service.js';
import type { ListLogsQueryDto } from '../activities/dto/list-logs-query.dto.js';
import type { CreateNoteDto } from './dto/note.dto.js';

@Injectable()
export class NotesService extends ActivityRecordsService {
  protected readonly type = 'note';
  protected readonly notFound = 'Nota no encontrada';

  findAll(query: ListLogsQueryDto) {
    return this.listLogs(query);
  }

  create(dto: CreateNoteDto) {
    return this.activities.create({ ...dto, type: this.type });
  }
}
