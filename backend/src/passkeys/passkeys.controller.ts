import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Authenticate, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuth } from '../auth/jwt-auth.provider.js';
import { ClientThrottlerGuard } from '../common/guards/client-throttler.guard.js';
import { LoginPasskeyDto, RegisterPasskeyDto } from './dto/passkey.dto.js';
import { PasskeysService } from './passkeys.service.js';

/**
 * Entrar sin contraseña con huella, cara o PIN del dispositivo.
 * Crear y quitar passkeys exige sesión de usuario (JWT): una API Key no puede.
 */
@ApiTags('Passkeys')
@Controller('passkeys')
export class PasskeysController {
  constructor(private readonly passkeys: PasskeysService) {}

  @Get()
  @ApiBearerAuth()
  @Authenticate({ providers: [JwtAuth] })
  @Can.Anyone()
  findMine() {
    return this.passkeys.findMine();
  }

  @Post('register/options')
  @ApiBearerAuth()
  @Authenticate({ providers: [JwtAuth] })
  @Can.Anyone()
  @HttpCode(200)
  registrationOptions() {
    return this.passkeys.registrationOptions();
  }

  @Post('register')
  @ApiBearerAuth()
  @Authenticate({ providers: [JwtAuth] })
  @Can.Anyone()
  register(@Body() dto: RegisterPasskeyDto) {
    return this.passkeys.register(dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @Authenticate({ providers: [JwtAuth] })
  @Can.Anyone()
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.passkeys.remove(id);
  }

  /** Máximo 10 por minuto por IP, como el login con contraseña. */
  @Post('login/options')
  @Public()
  @HttpCode(200)
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  loginOptions() {
    return this.passkeys.loginOptions();
  }

  @Post('login')
  @Public()
  @HttpCode(200)
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  login(@Body() dto: LoginPasskeyDto) {
    return this.passkeys.login(dto);
  }
}
