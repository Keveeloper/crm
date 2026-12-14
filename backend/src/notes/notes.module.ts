import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivitiesModule } from '../activities/activities.module.js';
import { Activity } from '../activities/activity.entity.js';
import { NotesController } from './notes.controller.js';
import { NotesService } from './notes.service.js';

/** Las notas son actividades de tipo `note`: comparten la tabla con las de cada registro. */
@Module({
  imports: [TypeOrmModule.forFeature([Activity]), ActivitiesModule],
  controllers: [NotesController],
  providers: [NotesService],
  exports: [NotesService],
})
export class NotesModule {}
