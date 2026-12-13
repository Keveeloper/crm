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
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiProduces, ApiTags } from '@nestjs/swagger';
import {
  AdminOnly,
  RequirePermission,
} from '../common/permissions/require-permission.decorator.js';
import {
  CreateQuoteTemplateDto,
  QuoteDesignDto,
  UpdateQuoteTemplateDto,
} from './dto/quote-template.dto.js';
import { QuoteTemplatesService } from './quote-templates.service.js';

@ApiTags('Plantillas de cotización')
@ApiBearerAuth()
@Controller('quote-templates')
export class QuoteTemplatesController {
  constructor(private readonly templates: QuoteTemplatesService) {}

  /** Id y nombre de cada plantilla, para elegir con cuál descargar. */
  @Get()
  @RequirePermission('quotes', 'view')
  findAll() {
    return this.templates.findAll();
  }

  @Get(':id')
  @AdminOnly()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.templates.findOne(id);
  }

  @Post()
  @AdminOnly()
  create(@Body() dto: CreateQuoteTemplateDto) {
    return this.templates.create(dto);
  }

  /** PDF de ejemplo con el diseño enviado, sin guardarlo. */
  @Post('preview')
  @HttpCode(200)
  @AdminOnly()
  @ApiProduces('application/pdf')
  async preview(@Body() dto: QuoteDesignDto) {
    return new StreamableFile(await this.templates.preview(dto), {
      type: 'application/pdf',
    });
  }

  @Patch(':id')
  @AdminOnly()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuoteTemplateDto,
  ) {
    return this.templates.update(id, dto);
  }

  @Delete(':id')
  @AdminOnly()
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.templates.remove(id);
  }
}
