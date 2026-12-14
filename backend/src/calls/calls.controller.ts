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
import { CreateCallDto, UpdateCallDto } from './dto/call.dto.js';
import { CallsService } from './calls.service.js';

@ApiTags('Llamadas')
@ApiBearerAuth()
@Controller('calls')
export class CallsController {
  constructor(private readonly calls: CallsService) {}

  @Get()
  @RequirePermission('calls', 'view')
  findAll(@Query() query: ListLogsQueryDto) {
    return this.calls.findAll(query);
  }

  @Get(':id')
  @RequirePermission('calls', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.calls.findOne(id);
  }

  @Post()
  @RequirePermission('calls', 'edit')
  create(@Body() dto: CreateCallDto) {
    return this.calls.create(dto);
  }

  @Patch(':id')
  @RequirePermission('calls', 'edit')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCallDto) {
    return this.calls.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('calls', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.calls.remove(id);
  }
}
