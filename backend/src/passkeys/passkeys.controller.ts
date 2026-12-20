import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { Authenticate } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuth } from '../auth/jwt-auth.provider.js';
import { AdminOnly } from '../common/permissions/require-permission.decorator.js';
import { NewPasskeyDto } from './dto/passkey.dto.js';
import { PasskeysService } from './passkeys.service.js';

/**
 * Passkeys del segundo paso del login. Solo con sesión de usuario (JWT): una API Key no puede.
 * El login con passkey está en /auth/login/passkey.
 */
@ApiTags('Passkeys')
@ApiBearerAuth()
@Authenticate({ providers: [JwtAuth] })
@Controller('passkeys')
export class PasskeysController {
  constructor(private readonly passkeys: PasskeysService) {}

  @Get()
  @Can.Anyone()
  findMine() {
    return this.passkeys.findMine();
  }

  /** Agregar otra passkey (otro dispositivo): paso 1, el reto. */
  @Post('options')
  @Can.Anyone()
  @HttpCode(200)
  addOptions() {
    return this.passkeys.addOptions();
  }

  /** Paso 2: guarda la passkey. */
  @Post()
  @Can.Anyone()
  add(@Body() dto: NewPasskeyDto) {
    return this.passkeys.add(dto);
  }

  @Get('users/:userId')
  @AdminOnly()
  findForUser(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.passkeys.findForUser(userId);
  }

  /** Revocar (ej. perdió el dispositivo). Sin passkeys, creará una nueva al entrar. */
  @Delete('users/:userId/:id')
  @AdminOnly()
  @HttpCode(204)
  async revoke(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.passkeys.revoke(userId, id);
  }
}
