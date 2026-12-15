import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import type { McpTokenVerifier } from '@nestjs/mcp';
import { isUUID } from 'class-validator';
import { createHash, randomBytes } from 'node:crypto';
import {
  IsNull,
  LessThan,
  MoreThan,
  Repository,
  type FindOptionsWhere,
} from 'typeorm';
import { ApiKeyAuth } from '../api-keys/api-key-auth.provider.js';
import { UsersService } from '../users/users.service.js';
import { AppConnection } from './app-connection.entity.js';
import type { ApproveDto, AuthorizeDto } from './dto/authorize.dto.js';
import { OAuthClient } from './oauth-client.entity.js';
import { isAllowedRedirect, matchesRedirect } from './redirect-uri.js';
import { READ_SCOPE, SCOPES } from './scopes.js';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const CODE_TTL = 5 * MINUTE;
const ACCESS_TTL = 60 * MINUTE;
/** Se renueva con cada uso: sin usarla por este tiempo, hay que volver a autorizar. */
const REFRESH_TTL = 60 * DAY;

const scopesOf = ({ canWrite }: AppConnection) =>
  canWrite ? SCOPES : [READ_SCOPE];

const sha256 = (value: string, encoding: 'hex' | 'base64url' = 'hex') =>
  createHash('sha256').update(value).digest(encoding);
const fromNow = (ms: number) => new Date(Date.now() + ms);

/** Error con el formato que exige OAuth (RFC 6749). */
const oauthError = (error: string, error_description: string) =>
  new BadRequestException({ error, error_description });

/**
 * Permite que un asistente como Claude use el CRM en nombre de un usuario (OAuth 2.1 con PKCE).
 * Los tokens tienen la forma `mcp_<id de la conexión>.<secreto>` y solo sirven en /mcp.
 */
@Injectable()
export class OAuthService implements McpTokenVerifier {
  private readonly logger = new Logger(OAuthService.name);
  /** Dirección pública del backend. */
  readonly issuer: string;
  readonly resource: string;
  /** Dirección del frontend, donde el usuario autoriza. */
  readonly appUrl: string;

  constructor(
    @InjectRepository(OAuthClient)
    private readonly clients: Repository<OAuthClient>,
    @InjectRepository(AppConnection)
    private readonly connections: Repository<AppConnection>,
    private readonly auth: AuthenticationContext,
    private readonly users: UsersService,
    private readonly apiKeys: ApiKeyAuth,
    config: ConfigService,
  ) {
    const url = (key: string, fallback: string) =>
      (config.get<string>(key) || fallback).replace(/\/$/, '');
    this.issuer = url(
      'PUBLIC_URL',
      `http://localhost:${config.get('PORT') ?? 3000}`,
    );
    this.resource = `${this.issuer}/mcp`;
    this.appUrl = url('APP_URL', 'http://localhost:5173');
  }

  metadata() {
    return {
      issuer: this.issuer,
      authorization_endpoint: `${this.appUrl}/connect`,
      token_endpoint: `${this.issuer}/oauth/token`,
      registration_endpoint: `${this.issuer}/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_methods_supported: ['none'],
      code_challenge_methods_supported: ['S256'],
      scopes_supported: SCOPES,
      authorization_response_iss_parameter_supported: true,
    };
  }

  // ---------- La aplicación ----------

  async register(body: Record<string, unknown>) {
    // Algunas (ej. Cursor) registran varias a la vez: se guardan solo las permitidas.
    const requested = body?.redirect_uris;
    const uris =
      Array.isArray(requested) && requested.length <= 10
        ? requested.filter(isAllowedRedirect)
        : [];
    if (!uris.length) {
      // Para saber qué dirección usa un asistente nuevo y decidir si se agrega.
      this.logger.warn(
        `Registro rechazado: ${JSON.stringify(requested).slice(0, 500)}`,
      );
      throw oauthError(
        'invalid_redirect_uri',
        'Solo se aceptan las direcciones de Claude, ChatGPT, Gemini o del propio computador',
      );
    }
    await this.removeUnusedClients();
    const name = typeof body.client_name === 'string' ? body.client_name : '';
    const client = await this.clients.save(
      this.clients.create({
        name: name.trim().slice(0, 100) || 'Aplicación sin nombre',
        redirectUris: uris,
      }),
    );
    return {
      client_id: client.id,
      client_id_issued_at: Math.floor(client.createdAt.getTime() / 1000),
      client_name: client.name,
      redirect_uris: client.redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: SCOPES.join(' '),
    };
  }

  /** Canjea el código o renueva el acceso. Cada código y cada token de renovación sirve una sola vez. */
  async token(body: Record<string, unknown>) {
    const text = (key: string) =>
      typeof body?.[key] === 'string' ? body[key] : '';
    this.assertResource(text('resource'));
    switch (text('grant_type')) {
      case 'authorization_code': {
        const { id, hash } = this.parse(text('code'));
        return this.issue(id, text('client_id'), {
          codeHash: hash,
          redirectUri: text('redirect_uri'),
          codeChallenge: sha256(text('code_verifier'), 'base64url'),
        });
      }
      case 'refresh_token': {
        const { id, hash } = this.parse(text('refresh_token'));
        return this.issue(id, text('client_id'), { refreshHash: hash });
      }
      default:
        throw oauthError(
          'unsupported_grant_type',
          'Tipo de solicitud no válido',
        );
    }
  }

  /** Lo llama el endpoint /mcp en cada petición. */
  async verifyAccessToken(token: string) {
    if (token.startsWith('crm_')) return this.verifyApiKey(token);
    const { id, hash } = this.parse(token);
    const connection = await this.connections.findOne({
      where: {
        id,
        accessHash: hash,
        accessExpiresAt: MoreThan(new Date()),
      },
      relations: { client: true },
    });
    const user =
      connection && (await this.users.findActiveById(connection.userId));
    if (!user) return null;
    await this.connections.update({ id }, { lastUsedAt: new Date() });
    user.via = connection.client!.name;
    return {
      token,
      clientId: connection.clientId,
      scopes: scopesOf(connection),
      expiresAt: Math.floor(connection.accessExpiresAt!.getTime() / 1000),
      resource: new URL(this.resource),
      extra: { user },
    };
  }

  /** Agentes sin pantalla para iniciar sesión: usan una API Key, con los permisos que tenga. */
  private async verifyApiKey(token: string) {
    const key = await this.apiKeys.verify(token);
    if (!key) return null;
    return {
      token,
      clientId: `api-key:${key.id}`,
      scopes: SCOPES,
      // El MCP exige un vencimiento: se vuelve a revisar en cada petición.
      expiresAt: Math.floor(
        (key.expiresAt ?? fromNow(ACCESS_TTL)).getTime() / 1000,
      ),
      resource: new URL(this.resource),
      extra: { user: key.user },
    };
  }

  // ---------- El usuario ----------

  /** Qué aplicación pide acceso, para mostrarlo antes de autorizar. */
  async describe(dto: AuthorizeDto) {
    const client = await this.clients.findOneBy({ id: dto.client_id });
    if (!client || !matchesRedirect(dto.redirect_uri, client.redirectUris))
      throw new BadRequestException(
        'La solicitud no es válida. Vuelve a conectar desde la aplicación.',
      );
    this.assertResource(dto.resource);
    return { name: client.name, host: new URL(dto.redirect_uri).hostname };
  }

  /** Crea la conexión y devuelve a dónde volver con el código. */
  async approve(dto: ApproveDto) {
    const user = this.auth.requireUser();
    if (user.type !== 'standard')
      throw new ForbiddenException('Solo una persona puede autorizar');
    await this.describe(dto);
    const secret = randomBytes(32).toString('base64url');
    const { id } = await this.connections.save(
      this.connections.create({
        userId: user.id,
        clientId: dto.client_id,
        redirectUri: dto.redirect_uri,
        codeChallenge: dto.code_challenge,
        canWrite: dto.canWrite,
        codeHash: sha256(secret),
        expiresAt: fromNow(CODE_TTL),
      }),
    );
    const url = new URL(dto.redirect_uri);
    url.searchParams.set('code', `mcp_${id}.${secret}`);
    if (dto.state !== undefined) url.searchParams.set('state', dto.state);
    url.searchParams.set('iss', this.issuer);
    return { redirectTo: url.href };
  }

  /** Mis aplicaciones conectadas y la dirección para conectar otra. */
  async findMine() {
    const connections = await this.connections.find({
      where: {
        userId: this.auth.requireUser().id,
        codeHash: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      relations: { client: true },
      order: { createdAt: 'DESC' },
    });
    return {
      url: this.resource,
      connections: connections.map((c) => ({
        id: c.id,
        name: c.client!.name,
        canWrite: c.canWrite,
        createdAt: c.createdAt,
        lastUsedAt: c.lastUsedAt,
      })),
    };
  }

  async disconnect(id: string) {
    const { affected } = await this.connections.delete({
      id,
      userId: this.auth.requireUser().id,
    });
    if (!affected) throw new NotFoundException('Conexión no encontrada');
  }

  // ---------- Internos ----------

  private async issue(
    id: string,
    clientId: string,
    proof: FindOptionsWhere<AppConnection>,
  ) {
    if (!isUUID(clientId))
      throw new UnauthorizedException({
        error: 'invalid_client',
        error_description: 'Aplicación desconocida',
      });
    const access = randomBytes(32).toString('base64url');
    const refresh = randomBytes(32).toString('base64url');
    // Verificar y reemplazar en una sola consulta: dos canjes a la vez no pueden ganar ambos.
    const { affected } = await this.connections.update(
      { ...proof, id, clientId, expiresAt: MoreThan(new Date()) },
      {
        codeHash: null,
        accessHash: sha256(access),
        accessExpiresAt: fromNow(ACCESS_TTL),
        refreshHash: sha256(refresh),
        expiresAt: fromNow(REFRESH_TTL),
      },
    );
    if (!affected)
      throw oauthError('invalid_grant', 'El permiso venció o ya se usó');
    // Puede ser menos de lo que pidió la aplicación: manda lo que eligió el usuario.
    const connection = await this.connections.findOneByOrFail({ id });
    return {
      access_token: `mcp_${id}.${access}`,
      token_type: 'Bearer',
      expires_in: ACCESS_TTL / 1000,
      refresh_token: `mcp_${id}.${refresh}`,
      scope: scopesOf(connection).join(' '),
    };
  }

  /** Con un formato inválido devuelve un id que no existe: se rechaza igual que uno vencido. */
  private parse(token: string) {
    const [, id, secret] =
      /^mcp_([\da-f-]{36})\.([\w-]{43})$/.exec(token) ?? [];
    return {
      id: id ?? '00000000-0000-0000-0000-000000000000',
      hash: sha256(secret ?? ''),
    };
  }

  private assertResource(resource?: string) {
    if (resource && resource.replace(/\/$/, '') !== this.resource)
      throw oauthError(
        'invalid_target',
        `El recurso debe ser ${this.resource}`,
      );
  }

  /** Claude se registra de nuevo en cada conexión: se borran los registros y permisos que no se usaron. */
  private async removeUnusedClients() {
    await this.connections.delete({ expiresAt: LessThan(new Date()) });
    await this.clients
      .createQueryBuilder()
      .delete()
      .where('created_at < :limit', { limit: fromNow(-DAY) })
      .andWhere('id NOT IN (SELECT client_id FROM app_connections)')
      .execute();
  }
}
