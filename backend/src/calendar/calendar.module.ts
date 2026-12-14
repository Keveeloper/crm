import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivitiesModule } from '../activities/activities.module.js';
import { Activity } from '../activities/activity.entity.js';
import { CalendarShare } from './calendar-share.entity.js';
import { CalendarSharesService } from './calendar-shares.service.js';
import { CalendarController } from './calendar.controller.js';
import { CalendarService } from './calendar.service.js';

/** Los eventos son actividades de tipo `meeting`: comparten la tabla con las de cada registro. */
@Module({
  imports: [
    TypeOrmModule.forFeature([Activity, CalendarShare]),
    ActivitiesModule,
  ],
  controllers: [CalendarController],
  providers: [CalendarService, CalendarSharesService],
  exports: [CalendarService],
})
export class CalendarModule {}
