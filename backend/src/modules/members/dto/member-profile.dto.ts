import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  MemberProfileVisibility,
  ProfileFieldVisibility,
} from '../schemas/member-profile.schema';

export class CreateMemberProfileDto {
  @ApiProperty({ maxLength: 100 })
  @IsString()
  @Length(1, 100)
  fullName!: string;

  @ApiPropertyOptional({
    maxLength: 60,
    description: 'Shown to other members; defaults to fullName.',
  })
  @IsOptional()
  @IsString()
  @Length(1, 60)
  displayName?: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  headline?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bio?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  state?: string;

  @ApiPropertyOptional({ minLength: 2, maxLength: 2, example: 'IN' })
  @IsOptional()
  @IsString()
  @Matches(/^$|^[A-Za-z]{2}$/)
  countryCode?: string;

  @ApiPropertyOptional({ enum: MemberProfileVisibility })
  @IsOptional()
  @IsEnum(MemberProfileVisibility)
  visibility?: MemberProfileVisibility;

  @ApiPropertyOptional({ enum: ProfileFieldVisibility })
  @IsOptional()
  @IsEnum(ProfileFieldVisibility)
  locationVisibility?: ProfileFieldVisibility;
}

export class UpdateMemberProfileDto extends PartialType(
  CreateMemberProfileDto,
) {}
