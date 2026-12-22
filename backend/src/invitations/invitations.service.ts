import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext, PasswordHasher } from '@nestjs/authentication';
import { Mailer } from '@nestjs/mail';
import { createHash, randomBytes } from 'node:crypto';
import { LessThan, Repository } from 'typeorm';
import { HistoryService } from '../history/history.service.js';
import { Organization } from '../organizations/organization.entity.js';
import { User } from '../users/user.entity.js';
import type { SetPasswordDto } from './dto/set-password.dto.js';
import {
  PasswordLink,
  type PasswordLinkPurpose,
} from './password-link.entity.js';
import { PasswordLinkMail } from './password-link.mail.js';

/** Cuántas horas sirve el enlace. */
const HOURS: Record<PasswordLinkPurpose, number> = { invite: 72, reset: 24 };
const INVALID =
  'El enlace no es válido o ya venció. Pide a tu administrador que te envíe uno nuevo.';

const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/** Invitaciones y restablecimiento de contraseña: un enlace de un solo uso que llega por correo. */
@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);
  private readonly appUrl: string;
  /** En producción sin RESEND_API_KEY no se envía nada (el enlace no debe quedar en los logs). */
  private readonly canSend: boolean;

  constructor(
    @InjectRepository(PasswordLink)
    private readonly links: Repository<PasswordLink>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Organization)
    private readonly organizations: Repository<Organization>,
    private readonly mailer: Mailer,
    private readonly auth: AuthenticationContext,
    private readonly passwordHasher: PasswordHasher,
    private readonly history: HistoryService,
    config: ConfigService,
  ) {
    this.appUrl = (
      config.get<string>('APP_URL') || 'http://localhost:5173'
    ).replace(/\/$/, '');
    this.canSend =
      !!config.get<string>('RESEND_API_KEY') ||
      !this.appUrl.startsWith('https://');
  }

  /** Envía la invitación a un usuario recién creado. Devuelve si el correo salió. */
  async invite(user: User): Promise<boolean> {
    try {
      await this.send(user, 'invite');
      return true;
    } catch (error) {
      this.logger.warn(
        `No se pudo enviar la invitación a ${user.id}: ${String(error)}`,
      );
      return false;
    }
  }

  /** Reenvía la invitación: solo si el usuario todavía no ha creado su contraseña. */
  async resendInvite(userId: string) {
    const user = await this.findPerson(userId);
    if (user.passwordSetAt || user.lastLoginAt)
      throw new BadRequestException(
        'Este usuario ya creó su contraseña. Para cambiarla, restablécela.',
      );
    await this.sendOrFail(user, 'invite');
  }

  /**
   * Restablece la contraseña: envía el enlace y, solo si el correo salió,
   * la contraseña actual deja de servir.
   */
  async reset(userId: string) {
    const before = await this.findPerson(userId);
    await this.sendOrFail(before, 'reset');
    const changes = { passwordHash: null, passwordSetAt: null };
    await this.users.update({ id: before.id }, changes);
    await this.history.recordChanges('users', before, changes);
  }

  /** Datos para la pantalla "Crea tu contraseña". */
  async peek(token: string) {
    const { link, user } = await this.findValid(token);
    const organization = await this.organizations.findOneBy({
      id: user.organizationId,
    });
    return {
      purpose: link.purpose,
      name: user.name,
      email: user.email,
      organization: organization?.name ?? '',
    };
  }

  /** Crea la contraseña con el enlace. El enlace se borra: no sirve dos veces. */
  async setPassword({ token, password }: SetPasswordDto) {
    const { link, user } = await this.findValid(token);
    const { affected } = await this.links.delete({ id: link.id });
    if (!affected) throw new BadRequestException(INVALID);
    const changes = {
      passwordHash: await this.passwordHasher.hash(password),
      passwordSetAt: new Date(),
    };
    await this.users.update({ id: user.id }, changes);
    await this.links.delete({ userId: user.id });
    await this.history.recordChanges('users', user, changes);
    return { email: user.email };
  }

  // ---------- Internos ----------

  private async sendOrFail(user: User, purpose: PasswordLinkPurpose) {
    try {
      await this.send(user, purpose);
    } catch (error) {
      this.logger.warn(
        `No se pudo enviar el correo a ${user.id}: ${String(error)}`,
      );
      throw new ServiceUnavailableException(
        'No se pudo enviar el correo. Inténtalo de nuevo en unos minutos.',
      );
    }
  }

  /** Crea el enlace (reemplaza los anteriores del usuario) y envía el correo. */
  private async send(user: User, purpose: PasswordLinkPurpose) {
    if (!this.canSend)
      throw new Error(
        'Falta RESEND_API_KEY: el envío de correos no está configurado',
      );
    const token = randomBytes(32).toString('base64url');
    const hours = HOURS[purpose];
    await this.links.delete({ expiresAt: LessThan(new Date()) });
    await this.links.delete({ userId: user.id });
    const link = await this.links.save(
      this.links.create({
        userId: user.id,
        purpose,
        tokenHash: hash(token),
        expiresAt: new Date(Date.now() + hours * 3_600_000),
      }),
    );
    // El logo no se carga por defecto (select: false): va en el correo.
    const organization = await this.organizations
      .createQueryBuilder('organization')
      .addSelect('organization.logo')
      .where('organization.id = :id', { id: user.organizationId })
      .getOne();
    try {
      await this.mailer.send(PasswordLinkMail, {
        to: { name: user.name, address: user.email },
        data: {
          purpose,
          name: user.name,
          email: user.email,
          organization: organization?.name ?? 'tu empresa',
          logo: organization?.logo,
          url: `${this.appUrl}/set-password?token=${token}`,
          hours,
        },
      });
    } catch (error) {
      await this.links.delete({ id: link.id });
      throw error;
    }
  }

  /** Usuario de la organización actual que inicia sesión (no API Keys) y está activo. */
  private async findPerson(id: string) {
    const user = await this.users.findOneBy({
      id,
      organizationId: this.auth.requireUser().organizationId,
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    if (user.type !== 'standard')
      throw new BadRequestException('Las API Keys no usan contraseña');
    if (!user.isActive)
      throw new BadRequestException(
        'El usuario está inactivo. Actívalo primero.',
      );
    return user;
  }

  private async findValid(token: string) {
    const link = await this.links.findOneBy({ tokenHash: hash(token) });
    if (!link || link.expiresAt < new Date())
      throw new BadRequestException(INVALID);
    const user = await this.users.findOneBy({ id: link.userId });
    if (!user?.isActive || user.type !== 'standard')
      throw new BadRequestException(INVALID);
    return { link, user };
  }
}
