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
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import {
  CreateOpportunityDto,
  ListOpportunitiesQueryDto,
  UpdateOpportunityDto,
} from './dto/opportunity.dto.js';
import { OpportunitiesService } from './opportunities.service.js';

@ApiTags('Oportunidades')
@ApiBearerAuth()
@Controller('opportunities')
export class OpportunitiesController {
  constructor(private readonly opportunities: OpportunitiesService) {}

  @Get()
  @RequirePermission('opportunities', 'view')
  findAll(@Query() query: ListOpportunitiesQueryDto) {
    return this.opportunities.findAll(query);
  }

  /** Tablero kanban por etapa (cerradas: últimos 30 días). */
  @Get('board')
  @RequirePermission('opportunities', 'view')
  board(@Query() query: ListOpportunitiesQueryDto) {
    return this.opportunities.board(query);
  }

  /** Oportunidades abiertas y ganado este mes. */
  @Get('stats')
  @RequirePermission('opportunities', 'view')
  stats() {
    return this.opportunities.stats();
  }

  @Get(':id')
  @RequirePermission('opportunities', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.opportunities.findOne(id);
  }

  @Post()
  @RequirePermission('opportunities', 'edit')
  create(@Body() dto: CreateOpportunityDto) {
    return this.opportunities.create(dto);
  }

  @Patch(':id')
  @RequirePermission('opportunities', 'edit')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOpportunityDto,
  ) {
    return this.opportunities.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('opportunities', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.opportunities.remove(id);
  }
}
