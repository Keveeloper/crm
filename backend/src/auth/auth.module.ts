import { Module } from '@nestjs/common';
import { HistoryModule } from '../history/history.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuth } from './jwt-auth.provider.js';

@Module({
  imports: [UsersModule, OrganizationsModule, HistoryModule],
  controllers: [AuthController],
  providers: [AuthService, JwtAuth],
  exports: [AuthService],
})
export class AuthModule {}
