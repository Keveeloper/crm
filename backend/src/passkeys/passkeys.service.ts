import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthenticationContext } from '@nestjs/authentication';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { LessThan, Repository } from 'typeorm';
import type { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { NewPasskeyDto, PasskeyAnswerDto } from './dto/passkey.dto.js';
import {
  PasskeyChallenge,
  type ChallengePurpose,
} from './passkey-challenge.entity.js';
import { Passkey } from './passkey.entity.js';

const CHALLENGE_TTL = 5 * 60_000;
const INVALID = 'No se pudo verificar la passkey. Ingresa de nuevo.';

/** Lo que el login devuelve en vez de la sesión cuando falta el segundo paso. */
export interface PasskeyStep {
  /** `enroll`: debe crear su primera passkey. `passkey`: debe usar una de las suyas. */
  mfa: 'enroll' | 'passkey';
  challengeId: string;
  options: unknown;
}

/**
 * Passkeys como segundo paso del login (como el MFA de Salesforce):
 * un administrador la activa por usuario; desde ahí, después de la contraseña,
 * el usuario confirma con la huella, la cara o el PIN de su dispositivo.
 */
@Injectable()
export class PasskeysService {
  /** Sitio donde se usa la passkey (el frontend). La passkey queda atada a su dominio. */
  private readonly origin: string;
  private readonly rpId: string;

  constructor(
    @InjectRepository(Passkey) private readonly repo: Repository<Passkey>,
    @InjectRepository(PasskeyChallenge)
    private readonly challenges: Repository<PasskeyChallenge>,
    private readonly auth: AuthenticationContext,
    private readonly users: UsersService,
    config: ConfigService,
  ) {
    this.origin = (
      config.get<string>('APP_URL') || 'http://localhost:5173'
    ).replace(/\/$/, '');
    this.rpId = new URL(this.origin).hostname;
  }

  // ---------- Login: segundo paso ----------

  /** Después de la contraseña: crear la primera passkey o usar una existente. */
  async startLogin(user: User): Promise<PasskeyStep> {
    const passkeys = await this.credentialsOf(user.id);
    if (!passkeys.length) {
      const options = await this.creationOptions(user, []);
      const challengeId = await this.saveChallenge(
        options.challenge,
        'enroll',
        user.id,
      );
      return { mfa: 'enroll', challengeId, options };
    }
    const options = await generateAuthenticationOptions({
      rpID: this.rpId,
      userVerification: 'required',
      allowCredentials: passkeys.map((p) => ({
        id: p.credentialId,
        transports: p.transports as AuthenticatorTransport[],
      })),
    });
    const challengeId = await this.saveChallenge(
      options.challenge,
      'login',
      user.id,
    );
    return { mfa: 'passkey', challengeId, options };
  }

  /** Revisa la firma con una passkey del usuario. Devuelve el usuario para darle la sesión. */
  async finishLogin(dto: PasskeyAnswerDto) {
    const { challenge, userId } = await this.takeChallenge(
      dto.challengeId,
      'login',
    );
    const response = dto.response as unknown as AuthenticationResponseJSON;
    const passkey =
      typeof response.id === 'string'
        ? await this.repo.findOne({
            where: { credentialId: response.id, userId },
            select: {
              id: true,
              credentialId: true,
              publicKey: true,
              counter: true,
              transports: true,
            },
          })
        : null;
    if (!passkey) throw new UnauthorizedException(INVALID);
    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpId,
      requireUserVerification: true,
      credential: {
        id: passkey.credentialId,
        publicKey: Buffer.from(passkey.publicKey, 'base64url'),
        counter: passkey.counter,
        transports: passkey.transports as AuthenticatorTransport[],
      },
    }).catch(() => null);
    if (!verification?.verified) throw new UnauthorizedException(INVALID);
    const user = await this.activeUser(userId);
    await this.repo.update(
      { id: passkey.id },
      {
        counter: verification.authenticationInfo.newCounter,
        backedUp: verification.authenticationInfo.credentialBackedUp,
        lastUsedAt: new Date(),
      },
    );
    return user;
  }

  /** Guarda la primera passkey del usuario. Devuelve el usuario para darle la sesión. */
  async finishEnroll(dto: NewPasskeyDto) {
    const { challenge, userId } = await this.takeChallenge(
      dto.challengeId,
      'enroll',
    );
    const user = await this.activeUser(userId);
    await this.savePasskey(user, challenge, dto, true);
    return user;
  }

  // ---------- Mis passkeys (con sesión) ----------

  findMine() {
    return this.listOf(this.auth.requireUser().id);
  }

  /** Agregar otra passkey (otro dispositivo). Solo si la verificación está activa. */
  async addOptions() {
    const user = this.auth.requireUser();
    if (!user.passkeyRequired)
      throw new BadRequestException(
        'Un administrador debe activar la verificación con passkey para tu usuario',
      );
    const options = await this.creationOptions(
      user,
      await this.credentialsOf(user.id),
    );
    const challengeId = await this.saveChallenge(
      options.challenge,
      'add',
      user.id,
    );
    return { challengeId, options };
  }

  async add(dto: NewPasskeyDto) {
    const user = this.auth.requireUser();
    const { challenge, userId } = await this.takeChallenge(
      dto.challengeId,
      'add',
    );
    if (userId !== user.id)
      throw new BadRequestException('El reto no es de tu usuario');
    return this.savePasskey(user, challenge, dto, false);
  }

  // ---------- Administración ----------

  /** Passkeys de un usuario de la organización, para el administrador. */
  async findForUser(userId: string) {
    await this.users.findOne(userId); // 404 si no es de la organización
    return this.listOf(userId);
  }

  /** Revoca una passkey (ej. perdió el celular). Si no le quedan, creará otra al entrar. */
  async revoke(userId: string, id: string) {
    await this.users.findOne(userId);
    const { affected } = await this.repo.delete({ id, userId });
    if (!affected) throw new NotFoundException('Passkey no encontrada');
  }

  // ---------- Ayudas ----------

  private listOf(userId: string) {
    return this.repo.find({ where: { userId }, order: { createdAt: 'DESC' } });
  }

  private credentialsOf(userId: string) {
    return this.repo.find({
      where: { userId },
      select: { id: true, credentialId: true, transports: true },
    });
  }

  private async activeUser(id: string) {
    const user = await this.users.findActiveById(id);
    if (!user || user.type !== 'standard' || !user.passkeyRequired)
      throw new UnauthorizedException(INVALID);
    return user;
  }

  private creationOptions(
    user: User,
    existing: Pick<Passkey, 'credentialId' | 'transports'>[],
  ) {
    return generateRegistrationOptions({
      rpName: this.rpId,
      rpID: this.rpId,
      userName: user.email,
      userDisplayName: user.name,
      userID: new TextEncoder().encode(user.id),
      attestationType: 'none',
      // Que el navegador no ofrezca crear otra en un dispositivo que ya tiene una.
      excludeCredentials: existing.map((p) => ({
        id: p.credentialId,
        transports: p.transports as AuthenticatorTransport[],
      })),
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'required',
      },
    });
  }

  private async savePasskey(
    user: User,
    challenge: string,
    dto: NewPasskeyDto,
    usedNow: boolean,
  ) {
    const verification = await verifyRegistrationResponse({
      response: dto.response as unknown as RegistrationResponseJSON,
      expectedChallenge: challenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpId,
      requireUserVerification: true,
    }).catch(() => null);
    if (!verification?.verified)
      throw new BadRequestException(
        'No se pudo crear la passkey. Ingresa de nuevo.',
      );
    const { credential, credentialBackedUp } = verification.registrationInfo;
    const passkey = await this.repo.save(
      this.repo.create({
        organizationId: user.organizationId,
        userId: user.id,
        name: dto.name.trim(),
        credentialId: credential.id,
        publicKey: Buffer.from(credential.publicKey).toString('base64url'),
        counter: credential.counter,
        transports: credential.transports ?? [],
        backedUp: credentialBackedUp,
        lastUsedAt: usedNow ? new Date() : null,
      }),
    );
    const { credentialId: _c, publicKey: _p, ...rest } = passkey;
    return rest;
  }

  private async saveChallenge(
    challenge: string,
    purpose: ChallengePurpose,
    userId: string,
  ) {
    await this.challenges.delete({ expiresAt: LessThan(new Date()) });
    const saved = await this.challenges.save(
      this.challenges.create({
        challenge,
        purpose,
        userId,
        expiresAt: new Date(Date.now() + CHALLENGE_TTL),
      }),
    );
    return saved.id;
  }

  /** Borra el reto al leerlo: cada reto sirve una sola vez (si dos lo intentan, solo uno lo borra). */
  private async takeChallenge(id: string, purpose: ChallengePurpose) {
    const row = await this.challenges.findOneBy({ id });
    const { affected } = row
      ? await this.challenges.delete({ id })
      : { affected: 0 };
    if (
      !row ||
      !affected ||
      row.purpose !== purpose ||
      row.expiresAt <= new Date()
    )
      throw new BadRequestException(
        'La verificación venció o ya se usó. Ingresa de nuevo.',
      );
    return row;
  }
}
