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
import { ConvertLeadDto } from './dto/convert-lead.dto.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import {
  CreateLeadQueryDto,
  ListLeadsQueryDto,
} from './dto/list-leads-query.dto.js';
import { UpdateLeadDto, UpsertLeadDto } from './dto/update-lead.dto.js';
import { LeadsService } from './leads.service.js';

@ApiTags('Candidatos')
@ApiBearerAuth()
@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  @RequirePermission('leads', 'view')
  findAll(@Query() query: ListLeadsQueryDto) {
    return this.leads.findAll(query);
  }

  /** Cantidad de candidatos por estado. */
  @Get('stats')
  @RequirePermission('leads', 'view')
  stats() {
    return this.leads.countByStatus();
  }

  @Get(':id')
  @RequirePermission('leads', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.leads.findOne(id);
  }

  /** 409 con `duplicates` si ya hay un candidato o cuenta con el mismo NIT o correo (salvo ?allowDuplicates=true). */
  @Post()
  @RequirePermission('leads', 'edit')
  create(@Body() dto: CreateLeadDto, @Query() query: CreateLeadQueryDto) {
    return this.leads.create(dto, query.allowDuplicates);
  }

  /**
   * Para integraciones: crea o actualiza el candidato con ese id externo.
   * Responde `{ created, lead }`. Se puede llamar varias veces sin duplicar.
   */
  @Put('by-external-id/:externalId')
  @RequirePermission('leads', 'edit')
  upsert(@Param('externalId') externalId: string, @Body() dto: UpsertLeadDto) {
    return this.leads.upsertByExternalId(externalId, dto);
  }

  @Patch(':id')
  @RequirePermission('leads', 'edit')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLeadDto) {
    return this.leads.update(id, dto);
  }

  /** Convierte en cuenta + contacto. 400 con `missingDocuments` si faltan documentos aprobados. */
  @Post(':id/convert')
  @RequirePermission('leads', 'edit')
  @HttpCode(200)
  convert(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ConvertLeadDto) {
    return this.leads.convert(id, dto);
  }

  @Delete(':id')
  @RequirePermission('leads', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.leads.remove(id);
  }
}
