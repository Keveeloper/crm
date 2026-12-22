import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext, PasswordHasher } from '@nestjs/authentication';
import { randomUUID } from 'node:crypto';
import { EntityManager, Repository } from 'typeorm';
import type { Paginated } from '../common/dto/pagination.dto.js';
import {
  isUniqueViolation,
  withAuditUsers,
} from '../common/database/query.helpers.js';
import {
  ACTIONS,
  APP_MODULES,
  permissionsForRole,
  type Permissions,
  type Role,
} from '../common/permissions/permissions.js';
import { HistoryService } from '../history/history.service.js';
import { InvitationsService } from '../invitations/invitations.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ListUsersQueryDto } from './dto/list-users-query.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { User } from './user.entity.js';

const ENTITY = 'users';

/** Deja solo módulos y acciones conocidos, con valores booleanos. */
function cleanPermissions(input: Permissions): Permissions {
  const result: Permissions = {};
  for (const module of APP_MODULES) {
    const source = input[module] ?? {};
    result[module] = Object.fromEntries(
      ACTIONS.map((action) => [
        action,
        (source as Record<string, unknown>)[action] === true,
      ]),
    ) as Permissions[typeof module];
  }
  return result;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly auth: AuthenticationContext,
    private readonly passwordHasher: PasswordHasher,
    private readonly history: HistoryService,
    private readonly invitations: InvitationsService,
  ) {}

  // ---------- CRUD (siempre dentro de la organización del usuario actual) ----------

  async findAll({
    page,
    limit,
    search,
    type,
  }: ListUsersQueryDto): Promise<Paginated<User>> {
    const qb = withAuditUsers(this.repo.createQueryBuilder('user'), 'user')
      .where('user.organizationId = :organizationId', {
        organizationId: this.organizationId(),
      })
      .andWhere('user.type = :type', { type: type ?? 'standard' });
    if (search) {
      qb.andWhere('(user.name ILIKE :search OR user.email ILIKE :search)', {
        search: `%${search}%`,
      });
    }
    const [data, total] = await qb
      .orderBy('user.name', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { data, total, page, limit };
  }

  lookup() {
    return this.repo.find({
      select: { id: true, name: true },
      where: {
        organizationId: this.organizationId(),
        isActive: true,
        type: 'standard',
      },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await withAuditUsers(
      this.repo.createQueryBuilder('user'),
      'user',
    )
      .where('user.id = :id', { id })
      .andWhere('user.organizationId = :organizationId', {
        organizationId: this.organizationId(),
      })
      .getOne();
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  /** Sin contraseña, le llega un correo para crearla: `invitationSent` dice si salió. */
  async create(
    dto: CreateUserDto,
  ): Promise<User & { invitationSent?: boolean }> {
    const me = this.auth.requireUser();
    const permissions =
      dto.role === 'custom' && dto.permissions
        ? cleanPermissions(dto.permissions)
        : permissionsForRole(dto.role);
    const user = await this.insert(this.repo.manager, {
      organizationId: me.organizationId,
      name: dto.name,
      email: dto.email,
      passwordHash: dto.password
        ? await this.passwordHasher.hash(dto.password)
        : null,
      passwordSetAt: dto.password ? new Date() : null,
      role: dto.role,
      permissions,
      createdById: me.id,
      updatedById: me.id,
    });
    await this.history.recordCreated(ENTITY, user);
    if (dto.password) return this.findOne(user.id);
    const invitationSent = await this.invitations.invite(user);
    return { ...(await this.findOne(user.id)), invitationSent };
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const me = this.auth.requireUser();
    const before = await this.findOne(id);
    const changes: Partial<User> = {};

    if (dto.name !== undefined) changes.name = dto.name;
    if (dto.email !== undefined) changes.email = dto.email.toLowerCase().trim();
    if (dto.isActive !== undefined) changes.isActive = dto.isActive;
    if (dto.passkeyRequired !== undefined) {
      if (me.role !== 'admin')
        throw new ForbiddenException(
          'Solo un administrador puede activar la passkey',
        );
      if (before.type === 'integration')
        throw new BadRequestException(
          'Las API Keys no usan passkey: no inician sesión',
        );
      changes.passkeyRequired = dto.passkeyRequired;
    }

    if (before.type === 'integration') {
      // Un usuario de integración siempre conserva su rol; solo se ajustan sus permisos.
      if (dto.permissions)
        changes.permissions = cleanPermissions(dto.permissions);
    } else if (dto.permissions) {
      changes.permissions = cleanPermissions(dto.permissions);
      changes.role = dto.role === 'admin' ? 'admin' : 'custom';
    } else if (dto.role && dto.role !== before.role) {
      changes.role = dto.role;
      changes.permissions = permissionsForRole(dto.role);
    }

    if (id === me.id && changes.isActive === false) {
      throw new BadRequestException('No puedes desactivar tu propio usuario');
    }
    const losesAdmin =
      before.role === 'admin' &&
      ((changes.role && changes.role !== 'admin') ||
        changes.isActive === false);
    if (losesAdmin && (await this.countActiveAdmins()) <= 1) {
      throw new BadRequestException(
        'Debe quedar al menos un administrador activo',
      );
    }

    try {
      await this.repo.update(
        { id, organizationId: me.organizationId },
        { ...changes, updatedById: me.id },
      );
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Ya existe un usuario con ese correo');
      throw error;
    }
    await this.history.recordChanges(ENTITY, before, changes);
    return this.findOne(id);
  }

  // ---------- Usados por otros módulos ----------

  /** Inserta un usuario (en la transacción que se pase). Correo duplicado → 409. */
  async insert(manager: EntityManager, data: Partial<User>): Promise<User> {
    try {
      return await manager.save(
        manager.create(User, {
          ...data,
          email: data.email!.toLowerCase().trim(),
        }),
      );
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Ya existe un usuario con ese correo');
      throw error;
    }
  }

  /** Crea el usuario técnico que respalda una API Key. */
  async createIntegrationUser(name: string): Promise<User> {
    const me = this.auth.requireUser();
    const user = await this.insert(this.repo.manager, {
      organizationId: me.organizationId,
      name,
      email: `integration-${randomUUID()}@integrations.local`,
      passwordHash: null,
      role: 'integration' satisfies Role,
      permissions: permissionsForRole('integration'),
      type: 'integration',
      createdById: me.id,
      updatedById: me.id,
    });
    await this.history.recordCreated(ENTITY, user);
    return user;
  }

  /** Usuario activo por id, sin filtrar por organización (lo usa la autenticación). */
  findActiveById(id: string): Promise<User | null> {
    return this.repo.findOneBy({ id, isActive: true });
  }

  /** Usuario con su hash de contraseña, para el login. */
  async findCredentials(
    email: string,
  ): Promise<{ user: User; passwordHash: string } | null> {
    const user = await this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: email.toLowerCase().trim() })
      .andWhere('user.isActive = true')
      .andWhere("user.type = 'standard'")
      .getOne();
    if (!user?.passwordHash) return null;
    const { passwordHash, ...rest } = user;
    return { user: rest as User, passwordHash };
  }

  async getPasswordHash(id: string): Promise<string | null> {
    const user = await this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id })
      .getOne();
    return user?.passwordHash ?? null;
  }

  async setPassword(id: string, password: string) {
    await this.repo.update(
      { id },
      {
        passwordHash: await this.passwordHasher.hash(password),
        passwordSetAt: new Date(),
      },
    );
  }

  async touchLastLogin(id: string) {
    await this.repo.update({ id }, { lastLoginAt: new Date() });
  }

  private organizationId() {
    return this.auth.requireUser().organizationId;
  }

  private countActiveAdmins() {
    return this.repo.countBy({
      organizationId: this.organizationId(),
      role: 'admin',
      isActive: true,
    });
  }
}
