import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';
import { PasskeyChallenge } from './passkey-challenge.entity.js';
import { Passkey } from './passkey.entity.js';
import { PasskeysController } from './passkeys.controller.js';
import { PasskeysService } from './passkeys.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Passkey, PasskeyChallenge]),
    AuthModule,
    UsersModule,
  ],
  controllers: [PasskeysController],
  providers: [PasskeysService],
})
export class PasskeysModule {}
