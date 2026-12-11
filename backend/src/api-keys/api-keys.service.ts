import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import { IsNull, Repository } from 'typeorm';
import { UsersService } from '../users/users.service.js';
import { ApiKeyAuth } from './api-key-auth.provider.js';
import { ApiKey } from './api-key.entity.js';
import { CreateApiKeyDto } from './dto/create-api-key.dto.js';

@Injectable()
export class ApiKeysService {
  constructor(
    @InjectRepository(ApiKey) private readonly repo: Repository<ApiKey>,
    private readonly auth: AuthenticationContext,
    private readonly apiKeyAuth: ApiKeyAuth,
    private readonly users: UsersService,
  ) {}

  findAll() {
    return this.repo.find({
      where: { organizationId: this.auth.requireUser().organizationId },
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Crea la llave y su usuario de integración. La llave completa solo se devuelve aquí:
   * después solo se guarda su hash.
   */
  async create(dto: CreateApiKeyDto) {
    const me = this.auth.requireUser();
    const user = await this.users.createIntegrationUser(dto.name);
    const { key, id, hash } = this.apiKeyAuth.generate();
    const apiKey = await this.repo.save(
      this.repo.create({
        id,
        hash,
        name: dto.name,
        organizationId: me.organizationId,
        userId: user.id,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        createdById: me.id,
      }),
    );
    const { hash: _hash, ...rest } = apiKey;
    return { ...rest, user, key };
  }

  /** Revoca la llave y desactiva su usuario de integración. */
  async revoke(id: string) {
    const me = this.auth.requireUser();
    const apiKey = await this.repo.findOneBy({
      id,
      organizationId: me.organizationId,
      revokedAt: IsNull(),
    });
    if (!apiKey) throw new NotFoundException('API Key no encontrada');
    await this.repo.update({ id }, { revokedAt: new Date() });
    await this.users.update(apiKey.userId, { isActive: false });
  }
}
