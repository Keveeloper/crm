import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ListLogsQueryDto } from '../activities/dto/list-logs-query.dto.js';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import { CreateNoteDto, UpdateNoteDto } from './dto/note.dto.js';
import { NotesService } from './notes.service.js';

@ApiTags('Notas')
@ApiBearerAuth()
@Controller('notes')
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Get()
  @RequirePermission('notes', 'view')
  findAll(@Query() query: ListLogsQueryDto) {
    return this.notes.findAll(query);
  }

  @Get(':id')
  @RequirePermission('notes', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.notes.findOne(id);
  }

  @Post()
  @RequirePermission('notes', 'edit')
  create(@Body() dto: CreateNoteDto) {
    return this.notes.create(dto);
  }

  @Patch(':id')
  @RequirePermission('notes', 'edit')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateNoteDto) {
    return this.notes.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('notes', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.notes.remove(id);
  }
}
