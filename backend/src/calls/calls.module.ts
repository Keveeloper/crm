import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivitiesModule } from '../activities/activities.module.js';
import { Activity } from '../activities/activity.entity.js';
import { CallsController } from './calls.controller.js';
import { CallsService } from './calls.service.js';

/** Las llamadas son actividades de tipo `call`: comparten la tabla con las de cada registro. */
@Module({
  imports: [TypeOrmModule.forFeature([Activity]), ActivitiesModule],
  controllers: [CallsController],
  providers: [CallsService],
  exports: [CallsService],
})
export class CallsModule {}
