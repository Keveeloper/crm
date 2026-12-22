import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientThrottlerGuard } from '../common/guards/client-throttler.guard.js';
import {
  AdminOnly,
  RequirePermission,
} from '../common/permissions/require-permission.decorator.js';
import { SetPasswordDto } from './dto/set-password.dto.js';
import { InvitationsService } from './invitations.service.js';

@ApiTags('Usuarios')
@Controller()
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  /** Reenvía el correo de invitación a un usuario que aún no crea su contraseña. */
  @Post('users/:id/invitation')
  @ApiBearerAuth()
  @RequirePermission('users', 'edit')
  @HttpCode(204)
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  resendInvite(@Param('id', ParseUUIDPipe) id: string) {
    return this.invitations.resendInvite(id);
  }

  /** Solo administradores. Envía el enlace para crear una nueva; la actual deja de servir. */
  @Post('users/:id/password-reset')
  @ApiBearerAuth()
  @AdminOnly()
  @HttpCode(204)
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  reset(@Param('id', ParseUUIDPipe) id: string) {
    return this.invitations.reset(id);
  }

  /** Pantalla "Crea tu contraseña": a quién pertenece el enlace del correo. */
  @Get('password-links/:token')
  @Public()
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  peek(@Param('token') token: string) {
    return this.invitations.peek(token);
  }

  /** Crea la contraseña con el enlace del correo. Después se inicia sesión normal. */
  @Post('password-links')
  @Public()
  @HttpCode(200)
  @UseGuards(ClientThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  setPassword(@Body() dto: SetPasswordDto) {
    return this.invitations.setPassword(dto);
  }
}
