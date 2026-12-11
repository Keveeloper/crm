import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ApiKeyProvider, AuthenticationRegistry } from '@nestjs/authentication';
import { IsNull, Repository } from 'typeorm';
import type { User } from '../users/user.entity.js';
import { ApiKey } from './api-key.entity.js';

/**
 * Autentica integraciones: `Authorization: Bearer crm_<id>_<secreto>`.
 * La petición queda a nombre del usuario de integración de la llave.
 */
@Injectable()
export class ApiKeyAuth extends ApiKeyProvider<User> {
  constructor(
    @InjectRepository(ApiKey) private readonly repo: Repository<ApiKey>,
    registry: AuthenticationRegistry,
  ) {
    super({ prefix: 'crm' });
    registry.registerProvider(this, { order: 2 });
  }

  async findKey(id: string) {
    const key = await this.repo
      .createQueryBuilder('key')
      .addSelect('key.hash')
      .innerJoinAndSelect('key.user', 'user', 'user.isActive = true')
      .where('key.id = :id', { id })
      .andWhere('key.revokedAt IS NULL')
      .getOne();
    if (!key?.user) return null;
    await this.repo.update(
      { id, revokedAt: IsNull() },
      { lastUsedAt: new Date() },
    );
    return { hash: key.hash, user: key.user, expiresAt: key.expiresAt };
  }
}
