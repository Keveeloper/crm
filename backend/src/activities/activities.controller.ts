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
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ActivitiesService } from './activities.service.js';
import {
  CreateActivityDto,
  ListActivitiesQueryDto,
  UpdateActivityDto,
} from './dto/activity.dto.js';

/**
 * Los permisos se revisan en el servicio: una actividad hereda los permisos
 * del registro al que está ligada (candidato, cuenta, caso…).
 * La lista general de tareas está en el módulo `tasks`.
 */
@ApiTags('Actividades')
@ApiBearerAuth()
@Can.Anyone()
@Controller('activities')
export class ActivitiesController {
  constructor(private readonly activities: ActivitiesService) {}

  /** Actividades de un registro: ?relatedType=leads&relatedId=… */
  @Get()
  findFor(@Query() query: ListActivitiesQueryDto) {
    return this.activities.findFor(query.relatedType, query.relatedId);
  }

  /** Mis tareas pendientes y próximas reuniones. */
  @Get('mine')
  findMine() {
    return this.activities.findMine();
  }

  @Post()
  create(@Body() dto: CreateActivityDto) {
    return this.activities.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateActivityDto,
  ) {
    return this.activities.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.activities.remove(id);
  }
}
