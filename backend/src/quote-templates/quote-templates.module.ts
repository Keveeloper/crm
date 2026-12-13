import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { QuoteTemplate } from './quote-template.entity.js';
import { QuoteTemplatesController } from './quote-templates.controller.js';
import { QuoteTemplatesService } from './quote-templates.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([QuoteTemplate]), OrganizationsModule],
  controllers: [QuoteTemplatesController],
  providers: [QuoteTemplatesService],
  exports: [QuoteTemplatesService],
})
export class QuoteTemplatesModule {}
