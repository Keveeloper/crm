import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { OptionalNotNull } from '../../common/decorators/optional.decorator.js';
import type { Proposal } from '../proposal.js';

export class ProposalBlockDto {
  @IsString()
  @Length(1, 60)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  text?: string | null;
}

export class ProposalDto implements Proposal {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  kicker?: string | null;

  @IsString()
  @Length(1, 80)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  highlight?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  intro?: string | null;

  @OptionalNotNull()
  @IsArray()
  @ArrayMaxSize(4)
  @IsString({ each: true })
  @Length(1, 60, { each: true })
  tags?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(40)
  priceNote?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  totalNote?: string | null;

  @OptionalNotNull()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => ProposalBlockDto)
  modules?: ProposalBlockDto[];

  @OptionalNotNull()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @Length(1, 200, { each: true })
  benefits?: string[];

  @OptionalNotNull()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @Length(1, 60, { each: true })
  extras?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(300)
  extrasNote?: string | null;

  @OptionalNotNull()
  @IsArray()
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => ProposalBlockDto)
  steps?: ProposalBlockDto[];

  @IsOptional()
  @IsString()
  @MaxLength(60)
  ctaTitle?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  ctaText?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  disclaimer?: string | null;
}
