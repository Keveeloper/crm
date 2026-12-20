import { IsObject, IsString, IsUUID, Length } from 'class-validator';

/** Respuesta del navegador a un reto: la valida la librería WebAuthn. */
class ChallengeAnswerDto {
  /** Id que devolvió el endpoint de opciones. */
  @IsUUID()
  challengeId: string;

  /** Lo que devuelve `navigator.credentials` en formato JSON. */
  @IsObject()
  response: Record<string, unknown>;
}

export class RegisterPasskeyDto extends ChallengeAnswerDto {
  @IsString()
  @Length(1, 80)
  name: string;
}

export class LoginPasskeyDto extends ChallengeAnswerDto {}
