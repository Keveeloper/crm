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
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import { CalendarSharesService } from './calendar-shares.service.js';
import { CalendarService } from './calendar.service.js';
import {
  CalendarRangeDto,
  CreateEventDto,
  ShareCalendarDto,
  UpdateEventDto,
} from './dto/calendar.dto.js';

@ApiTags('Calendario')
@ApiBearerAuth()
@Controller('calendar')
export class CalendarController {
  constructor(
    private readonly calendar: CalendarService,
    private readonly shares: CalendarSharesService,
  ) {}

  /** Eventos y tareas con fecha, míos y de quienes me comparten su calendario: ?from=…&to=… */
  @Get()
  @RequirePermission('calendar', 'view')
  findRange(@Query() { from, to }: CalendarRangeDto) {
    return this.calendar.findRange(from, to);
  }

  /** Con quién comparto mi calendario y quiénes me comparten el suyo. */
  @Get('shares')
  @RequirePermission('calendar', 'view')
  findShares() {
    return this.shares.find();
  }

  @Put('shares')
  @RequirePermission('calendar', 'view')
  share(@Body() dto: ShareCalendarDto) {
    return this.shares.replace(dto.userIds);
  }

  @Get(':id')
  @RequirePermission('calendar', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.calendar.findOne(id);
  }

  @Post()
  @RequirePermission('calendar', 'edit')
  create(@Body() dto: CreateEventDto) {
    return this.calendar.create(dto);
  }

  @Patch(':id')
  @RequirePermission('calendar', 'edit')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateEventDto) {
    return this.calendar.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('calendar', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.calendar.remove(id);
  }
}
