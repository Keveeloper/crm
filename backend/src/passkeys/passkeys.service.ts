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
import { AuthService } from '../auth/auth.service.js';
import { UsersService } from '../users/users.service.js';
import type { LoginPasskeyDto, RegisterPasskeyDto } from './dto/passkey.dto.js';
import { PasskeyChallenge } from './passkey-challenge.entity.js';
import { Passkey } from './passkey.entity.js';

const CHALLENGE_TTL = 5 * 60_000;
const INVALID =
  'No se pudo verificar la passkey. Si la quitaste del CRM, entra con tu contraseña.';

/**
 * Passkeys (WebAuthn): el usuario las crea con la sesión iniciada y luego entra con ellas
 * sin contraseña. La contraseña sigue funcionando como respaldo.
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
    private readonly authService: AuthService,
    private readonly users: UsersService,
    config: ConfigService,
  ) {
    this.origin = (
      config.get<string>('APP_URL') || 'http://localhost:5173'
    ).replace(/\/$/, '');
    this.rpId = new URL(this.origin).hostname;
  }

  findMine() {
    return this.repo.find({
      where: { userId: this.auth.requireUser().id },
      order: { createdAt: 'DESC' },
    });
  }

  /** Paso 1 para crear una passkey: el reto que firma el dispositivo. */
  async registrationOptions() {
    const user = this.auth.requireUser();
    const existing = await this.repo.find({
      where: { userId: user.id },
      select: { id: true, credentialId: true, transports: true },
    });
    const options = await generateRegistrationOptions({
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
        residentKey: 'required',
        userVerification: 'required',
      },
    });
    const challengeId = await this.saveChallenge(options.challenge, user.id);
    return { challengeId, options };
  }

  /** Paso 2: revisa la respuesta del dispositivo y guarda la llave pública. */
  async register(dto: RegisterPasskeyDto) {
    const user = this.auth.requireUser();
    const challenge = await this.takeChallenge(dto.challengeId, user.id);
    const verification = await verifyRegistrationResponse({
      response: dto.response as unknown as RegistrationResponseJSON,
      expectedChallenge: challenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpId,
      requireUserVerification: true,
    }).catch(() => null);
    if (!verification?.verified)
      throw new BadRequestException('No se pudo crear la passkey');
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
      }),
    );
    const { credentialId: _c, publicKey: _p, ...rest } = passkey;
    return rest;
  }

  async remove(id: string) {
    const { affected } = await this.repo.delete({
      id,
      userId: this.auth.requireUser().id,
    });
    if (!affected) throw new NotFoundException('Passkey no encontrada');
  }

  /** Paso 1 para entrar: un reto sin decir el usuario (el dispositivo ofrece sus passkeys). */
  async loginOptions() {
    const options = await generateAuthenticationOptions({
      rpID: this.rpId,
      userVerification: 'required',
    });
    const challengeId = await this.saveChallenge(options.challenge, null);
    return { challengeId, options };
  }

  /** Paso 2: revisa la firma con la llave pública guardada y entrega la sesión. */
  async login(dto: LoginPasskeyDto) {
    const challenge = await this.takeChallenge(dto.challengeId, null);
    const response = dto.response as unknown as AuthenticationResponseJSON;
    const passkey =
      typeof response.id === 'string'
        ? await this.repo.findOne({
            where: { credentialId: response.id },
            select: {
              id: true,
              userId: true,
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
    const user = await this.users.findActiveById(passkey.userId);
    if (!user || user.type !== 'standard')
      throw new UnauthorizedException(INVALID);
    await this.repo.update(
      { id: passkey.id },
      {
        counter: verification.authenticationInfo.newCounter,
        backedUp: verification.authenticationInfo.credentialBackedUp,
        lastUsedAt: new Date(),
      },
    );
    return this.authService.signIn(user, 'passkey');
  }

  private async saveChallenge(challenge: string, userId: string | null) {
    await this.challenges.delete({ expiresAt: LessThan(new Date()) });
    const saved = await this.challenges.save(
      this.challenges.create({
        challenge,
        userId,
        expiresAt: new Date(Date.now() + CHALLENGE_TTL),
      }),
    );
    return saved.id;
  }

  /** Borra el reto al leerlo: cada reto sirve una sola vez (si dos lo intentan, solo uno lo borra). */
  private async takeChallenge(id: string, userId: string | null) {
    const row = await this.challenges.findOneBy({ id });
    const { affected } = row
      ? await this.challenges.delete({ id })
      : { affected: 0 };
    if (
      !row ||
      !affected ||
      row.userId !== userId ||
      row.expiresAt <= new Date()
    )
      throw new BadRequestException(
        'El reto venció o ya se usó. Intenta de nuevo.',
      );
    return row.challenge;
  }
}
