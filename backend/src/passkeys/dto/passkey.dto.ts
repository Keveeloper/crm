import { IsObject, IsString, IsUUID, Length } from 'class-validator';

/** Respuesta del navegador a un reto: la valida la librería WebAuthn. */
export class PasskeyAnswerDto {
  /** Id que devolvió el paso anterior. */
  @IsUUID()
  challengeId: string;

  /** Lo que devuelve `navigator.credentials` en formato JSON. */
  @IsObject()
  response: Record<string, unknown>;
}

/** Crear una passkey: además, el nombre para reconocerla. */
export class NewPasskeyDto extends PasskeyAnswerDto {
  @IsString()
  @Length(1, 80)
  name: string;
}
