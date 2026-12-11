import { IsEmail, IsString, Length, MaxLength } from 'class-validator';

/** Crea una organización nueva con su primer usuario administrador. */
export class RegisterDto {
  @IsString()
  @Length(2, 150)
  organizationName: string;

  @IsString()
  @Length(2, 120)
  name: string;

  @IsEmail()
  @MaxLength(180)
  email: string;

  @IsString()
  @Length(8, 100)
  password: string;
}
