import { IsString, Length, MaxLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @MaxLength(100)
  currentPassword: string;

  @IsString()
  @Length(8, 100)
  newPassword: string;
}
