import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HistoryModule } from '../history/history.module.js';
import { Organization } from '../organizations/organization.entity.js';
import { User } from '../users/user.entity.js';
import { InvitationsController } from './invitations.controller.js';
import { InvitationsService } from './invitations.service.js';
import { PasswordLink } from './password-link.entity.js';
import { PasswordLinkMail } from './password-link.mail.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PasswordLink, User, Organization]),
    HistoryModule,
  ],
  controllers: [InvitationsController],
  providers: [InvitationsService, PasswordLinkMail],
  exports: [InvitationsService],
})
export class InvitationsModule {}
