import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import { Authenticate } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuth } from '../auth/jwt-auth.provider.js';
import { AdminOnly } from '../common/permissions/require-permission.decorator.js';
import { ApiKeysService } from './api-keys.service.js';
import { CreateApiKeyDto } from './dto/create-api-key.dto.js';

/**
 * Gestión de API Keys: solo administradores y solo con sesión de usuario (JWT),
 * así una llave filtrada no puede crear más llaves.
 */
@ApiTags('API Keys')
@ApiBearerAuth()
@Authenticate({ providers: [JwtAuth] })
@AdminOnly()
@Controller('api-keys')
export class ApiKeysController {
  constructor(private readonly apiKeys: ApiKeysService) {}

  @Get()
  findAll() {
    return this.apiKeys.findAll();
  }

  @Post()
  create(@Body() dto: CreateApiKeyDto) {
    return this.apiKeys.create(dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async revoke(@Param('id') id: string) {
    await this.apiKeys.revoke(id);
  }
}
