import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivitiesModule } from '../activities/activities.module.js';
import { HistoryModule } from '../history/history.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { SupportCase } from './case.entity.js';
import { CasesController } from './cases.controller.js';
import { CasesService } from './cases.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([SupportCase]),
    HistoryModule,
    ActivitiesModule,
    OrganizationsModule,
  ],
  controllers: [CasesController],
  providers: [CasesService],
  exports: [CasesService],
})
export class CasesModule {}
