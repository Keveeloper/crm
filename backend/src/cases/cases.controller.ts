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
import { CasesService } from './cases.service.js';
import {
  CreateCaseDto,
  ListCasesQueryDto,
  UpdateCaseDto,
} from './dto/case.dto.js';

@ApiTags('Casos')
@ApiBearerAuth()
@Controller('cases')
export class CasesController {
  constructor(private readonly cases: CasesService) {}

  @Get()
  @RequirePermission('cases', 'view')
  findAll(@Query() query: ListCasesQueryDto) {
    return this.cases.findAll(query);
  }

  /** Casos abiertos, urgentes y sin asignar. */
  @Get('stats')
  @RequirePermission('cases', 'view')
  stats() {
    return this.cases.stats();
  }

  @Get(':id')
  @RequirePermission('cases', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.cases.findOne(id);
  }

  @Post()
  @RequirePermission('cases', 'edit')
  create(@Body() dto: CreateCaseDto) {
    return this.cases.create(dto);
  }

  @Patch(':id')
  @RequirePermission('cases', 'edit')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCaseDto) {
    return this.cases.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('cases', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.cases.remove(id);
  }
}
