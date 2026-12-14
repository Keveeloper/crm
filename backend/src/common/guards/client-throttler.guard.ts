import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * Límite de intentos por usuario y no por proxy: en Railway todas las peticiones
 * llegan desde la misma IP, y la real viene en `X-Real-IP`.
 */
@Injectable()
export class ClientThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(req: Request): Promise<string> {
    return Promise.resolve(req.header('x-real-ip') ?? req.ip ?? 'unknown');
  }
}
