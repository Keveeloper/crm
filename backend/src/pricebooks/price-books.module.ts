import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HistoryModule } from '../history/history.module.js';
import { PriceBook } from './price-book.entity.js';
import { PriceBooksController } from './price-books.controller.js';
import { PriceBooksService } from './price-books.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([PriceBook]), HistoryModule],
  controllers: [PriceBooksController],
  providers: [PriceBooksService],
  exports: [PriceBooksService],
})
export class PriceBooksModule {}
