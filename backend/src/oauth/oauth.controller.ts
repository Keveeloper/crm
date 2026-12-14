import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiExcludeController, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ClientThrottlerGuard } from '../common/guards/client-throttler.guard.js';
import { ApproveDto, AuthorizeDto } from './dto/authorize.dto.js';
import { OAuthService } from './oauth.service.js';

/** Rutas que usa la aplicación (Claude), en la raíz y con los nombres del estándar OAuth. */
@ApiExcludeController()
@Public()
@Controller()
export class OAuthController {
  constructor(private readonly oauth: OAuthService) {}

  @Get('.well-known/oauth-authorization-server')
  metadata() {
    return this.oauth.metadata();
  }

  @Post('oauth/register')
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  register(@Body() body: Record<string, unknown>) {
    return this.oauth.register(body);
  }

  @Post('oauth/token')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @UseGuards(ClientThrottlerGuard)
  token(@Body() body: Record<string, unknown>) {
    return this.oauth.token(body);
  }
}

/** Rutas del frontend: autorizar una aplicación y ver o quitar las mías. */
@ApiTags('Aplicaciones conectadas')
@ApiBearerAuth()
@Can.Anyone()
@Controller('connections')
export class ConnectionsController {
  constructor(private readonly oauth: OAuthService) {}

  @Get()
  findMine() {
    return this.oauth.findMine();
  }

  @Get('request')
  describe(@Query() dto: AuthorizeDto) {
    return this.oauth.describe(dto);
  }

  @Post()
  approve(@Body() dto: ApproveDto) {
    return this.oauth.approve(dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async disconnect(@Param('id', ParseUUIDPipe) id: string) {
    await this.oauth.disconnect(id);
  }
}
