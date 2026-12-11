import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';

export class UpdateOrganizationDto {
  @OptionalNotNull()
  @IsString()
  @Length(2, 150)
  name?: string;

  /** NIT u otro identificador tributario. */
  @IsOptional()
  @IsString()
  @MaxLength(30)
  taxId?: string | null;
}
