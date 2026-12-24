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
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiProduces, ApiTags } from '@nestjs/swagger';
import { ClientThrottlerGuard } from '../common/guards/client-throttler.guard.js';
import { RequirePermission } from '../common/permissions/require-permission.decorator.js';
import {
  CreateQuoteDto,
  ListQuotesQueryDto,
  QuotePdfQueryDto,
  UpdateQuoteDto,
  UpdateQuoteStatusDto,
} from './dto/quote.dto.js';
import { SendQuoteDto } from './dto/send-quote.dto.js';
import { QuotesService } from './quotes.service.js';

@ApiTags('Cotizaciones')
@ApiBearerAuth()
@Controller('quotes')
export class QuotesController {
  constructor(private readonly quotes: QuotesService) {}

  @Get()
  @RequirePermission('quotes', 'view')
  findAll(@Query() query: ListQuotesQueryDto) {
    return this.quotes.findAll(query);
  }

  @Get(':id')
  @RequirePermission('quotes', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.quotes.findOne(id);
  }

  /** Sin `templateId` usa la plantilla predeterminada. */
  @Get(':id/pdf')
  @RequirePermission('quotes', 'view')
  @ApiProduces('application/pdf')
  async pdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() { templateId }: QuotePdfQueryDto,
  ) {
    const { number, file } = await this.quotes.pdf(id, templateId);
    return new StreamableFile(file, {
      type: 'application/pdf',
      disposition: `inline; filename="${number}.pdf"`,
    });
  }

  /** Envía la cotización al cliente con el PDF adjunto. Si estaba en borrador, queda enviada. */
  @Post(':id/email')
  @RequirePermission('quotes', 'edit')
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  send(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SendQuoteDto) {
    return this.quotes.send(id, dto);
  }

  @Post()
  @RequirePermission('quotes', 'edit')
  create(@Body() dto: CreateQuoteDto) {
    return this.quotes.create(dto);
  }

  /** Solo en borrador (409 si ya se envió). */
  @Patch(':id')
  @RequirePermission('quotes', 'edit')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateQuoteDto) {
    return this.quotes.update(id, dto);
  }

  /** Enviar, aceptar, rechazar o volver a borrador. Al aceptarla, queda sincronizada con la oportunidad. Si la oportunidad ya está ganada, la aceptada no cambia (409). */
  @Patch(':id/status')
  @RequirePermission('quotes', 'edit')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuoteStatusDto,
  ) {
    return this.quotes.updateStatus(id, dto.status);
  }

  /** Sincroniza: la oportunidad toma los productos y el valor de esta cotización (reemplaza la anterior). */
  @Put(':id/sync')
  @RequirePermission('quotes', 'edit')
  sync(@Param('id', ParseUUIDPipe) id: string) {
    return this.quotes.sync(id);
  }

  /** Deja de sincronizar. La oportunidad conserva los productos y el valor que tenía. */
  @Delete(':id/sync')
  @RequirePermission('quotes', 'edit')
  unsync(@Param('id', ParseUUIDPipe) id: string) {
    return this.quotes.unsync(id);
  }

  @Delete(':id')
  @RequirePermission('quotes', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.quotes.remove(id);
  }
}
