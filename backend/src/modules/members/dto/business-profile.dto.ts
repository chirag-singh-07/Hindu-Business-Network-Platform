import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsArray,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Matches,
  MaxLength,
  ArrayMaxSize,
  ArrayUnique,
} from 'class-validator';
import { BusinessType } from '../schemas/business-profile.schema';
import {
  MemberProfileVisibility,
  ProfileFieldVisibility,
} from '../schemas/member-profile.schema';

export class CreateBusinessProfileDto {
  @ApiProperty({ maxLength: 160 })
  @IsString()
  @Length(1, 160)
  businessName!: string;

  @ApiProperty({ enum: BusinessType })
  @IsEnum(BusinessType)
  businessType!: BusinessType;

  @ApiProperty({ maxLength: 80 })
  @IsString()
  @Length(1, 80)
  industry!: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiPropertyOptional({ maxLength: 1500 })
  @IsOptional()
  @IsString()
  @MaxLength(1500)
  description?: string;

  @ApiPropertyOptional({ maxLength: 2048, example: 'https://example.com' })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  @MaxLength(2048)
  website?: string;

  @ApiPropertyOptional({ type: [String], maxItems: 25 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(25)
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  productsAndServices?: string[];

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

  @ApiProperty({ maxLength: 160 })
  @IsString()
  @Length(1, 160)
  addressLine1!: string;

  @ApiProperty({ maxLength: 20 })
  @IsString()
  @Length(1, 20)
  postalCode!: string;

  @ApiProperty()
  @IsEmail()
  @MaxLength(254)
  contactEmail!: string;

  @ApiProperty({ example: '+919876543210' })
  @Matches(/^\+?[1-9]\d{7,14}$/)
  contactPhone!: string;

  @ApiPropertyOptional({
    maxLength: 15,
    description: 'Indian GSTIN; visible only to the account owner.',
  })
  @IsOptional()
  @Matches(/^\d{2}[A-Z0-9]{13}$/i)
  gstin?: string;

  @ApiPropertyOptional({ enum: MemberProfileVisibility })
  @IsOptional()
  @IsEnum(MemberProfileVisibility)
  visibility?: MemberProfileVisibility;

  @ApiPropertyOptional({ enum: ProfileFieldVisibility })
  @IsOptional()
  @IsEnum(ProfileFieldVisibility)
  contactVisibility?: ProfileFieldVisibility;
}

export class UpdateBusinessProfileDto extends PartialType(
  CreateBusinessProfileDto,
) {}
