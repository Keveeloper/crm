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
import { AuthService } from './auth.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Máximo 10 intentos por minuto por IP. */
  @Post('login')
  @Public()
  @HttpCode(200)
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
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
