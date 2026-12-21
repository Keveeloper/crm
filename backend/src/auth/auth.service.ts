import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AuthenticationContext,
  PasswordHasher,
  TokenService,
} from '@nestjs/authentication';
import { DataSource } from 'typeorm';
import { permissionsForRole } from '../common/permissions/permissions.js';
import { HistoryService } from '../history/history.service.js';
import { PasskeysService } from '../passkeys/passkeys.service.js';
import type {
  NewPasskeyDto,
  PasskeyAnswerDto,
} from '../passkeys/dto/passkey.dto.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import type { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
    private readonly auth: AuthenticationContext,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly users: UsersService,
    private readonly organizations: OrganizationsService,
    private readonly history: HistoryService,
    private readonly passkeys: PasskeysService,
  ) {}

  /** Crea una organización con su administrador. Se puede apagar con ALLOW_SIGNUP=false. */
  async register(dto: RegisterDto) {
    if (this.config.get('ALLOW_SIGNUP') !== 'true') {
      throw new ForbiddenException(
        'El registro de nuevas cuentas está deshabilitado',
      );
    }
    const user = await this.dataSource.transaction(async (manager) => {
      const organization = await this.organizations.create(
        manager,
        dto.organizationName,
      );
      return this.users.insert(manager, {
        organizationId: organization.id,
        name: dto.name,
        email: dto.email,
        passwordHash: await this.passwordHasher.hash(dto.password),
        passwordSetAt: new Date(),
        role: 'admin',
        permissions: permissionsForRole('admin'),
      });
    });
    await this.history.recordCreated('users', user);
    return this.signIn(user);
  }

  async login(dto: LoginDto) {
    const found = await this.users.findCredentials(dto.email);
    // verify() revisa un hash falso si el correo no existe: así no se revela qué correos existen.
    const valid = await this.passwordHasher.verify(
      dto.password,
      found?.passwordHash,
    );
    if (!valid || !found)
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    // Con passkey obligatoria, la contraseña sola no da la sesión: falta el segundo paso.
    if (found.user.passkeyRequired) return this.passkeys.startLogin(found.user);
    return this.signIn(found.user);
  }

  /** Segundo paso: confirmar con una passkey del usuario. */
  async loginWithPasskey(dto: PasskeyAnswerDto) {
    return this.signIn(await this.passkeys.finishLogin(dto), 'passkey');
  }

  /** Segundo paso la primera vez (o después de revocarlas): crear su passkey. */
  async enrollPasskey(dto: NewPasskeyDto) {
    return this.signIn(await this.passkeys.finishEnroll(dto), 'passkey');
  }

  async me() {
    const user = this.auth.requireUser();
    const organization = await this.organizations.findCurrent();
    return { user, organization };
  }

  async changePassword(dto: ChangePasswordDto) {
    const user = this.auth.requireUser();
    const hash = await this.users.getPasswordHash(user.id);
    if (!(await this.passwordHasher.verify(dto.currentPassword, hash))) {
      throw new BadRequestException('La contraseña actual no es correcta');
    }
    await this.users.setPassword(user.id, dto.newPassword);
  }

  private async signIn(
    user: User,
    method: 'password' | 'passkey' = 'password',
  ) {
    await this.users.touchLastLogin(user.id);
    const token = await this.tokens.issue(user.id, { method });
    return { ...token, user };
  }
}
