import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module.js';
import { AppConnection } from './app-connection.entity.js';
import { McpAuth } from './mcp-auth.provider.js';
import { OAuthClient } from './oauth-client.entity.js';
import { ConnectionsController, OAuthController } from './oauth.controller.js';
import { OAuthService } from './oauth.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([OAuthClient, AppConnection]),
    UsersModule,
  ],
  controllers: [OAuthController, ConnectionsController],
  providers: [OAuthService, McpAuth],
  exports: [OAuthService],
})
export class OAuthModule {}
