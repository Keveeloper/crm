import { Injectable, type ExecutionContext } from '@nestjs/common';
import {
  AuthenticationProvider,
  AuthenticationRegistry,
} from '@nestjs/authentication';
import { McpExecutionContext, type McpContextType } from '@nestjs/mcp';
import type { User } from '../users/user.entity.js';

/**
 * Pone al usuario que autorizó la aplicación como usuario de cada herramienta del MCP, con sus permisos.
 * Fuera del MCP no responde: ese token no sirve en el resto de la API.
 */
@Injectable()
export class McpAuth extends AuthenticationProvider<User> {
  constructor(registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this, { order: 0 });
  }

  authenticate(context: ExecutionContext) {
    if (context.getType<McpContextType | 'http'>() !== 'mcp') return null;
    const user = McpExecutionContext.create(context).getAuthInfo()?.extra?.user;
    return user ? { user: user as User } : null;
  }
}
