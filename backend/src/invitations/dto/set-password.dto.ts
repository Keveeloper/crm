import { IsString, Length, MaxLength } from 'class-validator';

export class SetPasswordDto {
  /** El token que llegó en el enlace del correo. */
  @IsString()
  @MaxLength(100)
  token: string;

  @IsString()
  @Length(8, 100)
  password: string;
}
