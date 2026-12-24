import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HistoryModule } from '../history/history.module.js';
import { OpportunitiesModule } from '../opportunities/opportunities.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { PriceBooksModule } from '../pricebooks/price-books.module.js';
import { QuoteTemplatesModule } from '../quote-templates/quote-templates.module.js';
import { Quote } from './quote.entity.js';
import { QuoteMail } from './quote.mail.js';
import { QuotesController } from './quotes.controller.js';
import { QuotesService } from './quotes.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Quote]),
    HistoryModule,
    OpportunitiesModule,
    OrganizationsModule,
    PriceBooksModule,
    QuoteTemplatesModule,
  ],
  controllers: [QuotesController],
  providers: [QuotesService, QuoteMail],
  exports: [QuotesService],
})
export class QuotesModule {}
