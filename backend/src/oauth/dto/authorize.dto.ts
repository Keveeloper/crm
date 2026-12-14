import {
  Equals,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

/** Lo que la aplicación manda a la pantalla de autorización (nombres de OAuth 2.1). */
export class AuthorizeDto {
  @Equals('code')
  response_type: string;

  @IsUUID()
  client_id: string;

  @IsString()
  @MaxLength(500)
  redirect_uri: string;

  /** SHA-256 en base64url: 43 caracteres. */
  @Matches(/^[\w-]{43}$/)
  code_challenge: string;

  @Equals('S256')
  code_challenge_method: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  resource?: string;
}

/** Lo que el usuario decidió en la pantalla de autorización. */
export class ApproveDto extends AuthorizeDto {
  /** true: también crear y editar. */
  @IsBoolean()
  canWrite: boolean;
}
