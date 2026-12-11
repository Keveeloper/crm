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
import {
  CreatePriceBookDto,
  ListPriceBooksQueryDto,
  ReplaceEntriesDto,
  UpdatePriceBookDto,
} from './dto/price-book.dto.js';
import { PriceBooksService } from './price-books.service.js';

@ApiTags('Listas de precios')
@ApiBearerAuth()
@Controller('pricebooks')
export class PriceBooksController {
  constructor(private readonly priceBooks: PriceBooksService) {}

  @Get()
  @RequirePermission('pricebooks', 'view')
  findAll(@Query() query: ListPriceBooksQueryDto) {
    return this.priceBooks.findAll(query);
  }

  @Get(':id')
  @RequirePermission('pricebooks', 'view')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.priceBooks.findOne(id);
  }

  @Post()
  @RequirePermission('pricebooks', 'edit')
  create(@Body() dto: CreatePriceBookDto) {
    return this.priceBooks.create(dto);
  }

  @Patch(':id')
  @RequirePermission('pricebooks', 'edit')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePriceBookDto,
  ) {
    return this.priceBooks.update(id, dto);
  }

  /** Reemplaza todos los precios de la lista. */
  @Put(':id/entries')
  @RequirePermission('pricebooks', 'edit')
  replaceEntries(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReplaceEntriesDto,
  ) {
    return this.priceBooks.replaceEntries(id, dto.entries);
  }

  @Delete(':id')
  @RequirePermission('pricebooks', 'delete')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.priceBooks.remove(id);
  }
}
