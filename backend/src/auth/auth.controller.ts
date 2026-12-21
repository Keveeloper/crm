import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { ClientThrottlerGuard } from '../common/guards/client-throttler.guard.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  NewPasskeyDto,
  PasskeyAnswerDto,
} from '../passkeys/dto/passkey.dto.js';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Máximo 10 intentos por minuto por IP.
   * Si el usuario tiene passkey obligatoria, no devuelve la sesión sino `{ mfa, challengeId, options }`:
   * `mfa: 'passkey'` sigue en /auth/login/passkey y `mfa: 'enroll'` en /auth/login/passkey/enroll.
   */
  @Post('login')
  @Public()
  @HttpCode(200)
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  /** Segundo paso: la firma de una passkey del usuario. Devuelve la sesión. */
  @Post('login/passkey')
  @Public()
  @HttpCode(200)
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  loginWithPasskey(@Body() dto: PasskeyAnswerDto) {
    return this.authService.loginWithPasskey(dto);
  }

  /** Segundo paso sin passkeys todavía: crea la primera. Devuelve la sesión. */
  @Post('login/passkey/enroll')
  @Public()
  @HttpCode(200)
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  enrollPasskey(@Body() dto: NewPasskeyDto) {
    return this.authService.enrollPasskey(dto);
  }

  @Post('register')
  @Public()
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @Can.Anyone()
  me() {
    return this.authService.me();
  }

  @Post('change-password')
  @ApiBearerAuth()
  @Can.Anyone()
  @HttpCode(204)
  async changePassword(@Body() dto: ChangePasswordDto) {
    await this.authService.changePassword(dto);
  }
}
