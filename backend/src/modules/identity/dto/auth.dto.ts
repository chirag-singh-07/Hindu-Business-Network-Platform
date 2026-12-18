import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsBoolean,
  Equals,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  MinLength,
  Matches,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ maxLength: 60 })
  @IsString()
  @Length(1, 60)
  firstName!: string;

  @ApiProperty({ maxLength: 60 })
  @IsString()
  @Length(1, 60)
  lastName!: string;

  @ApiProperty({ example: 'member@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: '+919876543210' })
  @Matches(/^\+?[1-9]\d{7,14}$/)
  phone!: string;

  @ApiProperty({ maxLength: 160 })
  @IsString()
  @Length(1, 160)
  addressLine1!: string;

  @ApiProperty({ maxLength: 80 })
  @IsString()
  @Length(1, 80)
  city!: string;

  @ApiProperty({ maxLength: 80 })
  @IsString()
  @Length(1, 80)
  state!: string;

  @ApiProperty({ example: 'IN' })
  @Matches(/^[A-Za-z]{2}$/)
  countryCode!: string;

  @ApiProperty({ maxLength: 20 })
  @IsString()
  @Length(1, 20)
  postalCode!: string;

  @ApiProperty({ description: 'Must be true; records acceptance of current terms.' })
  @IsBoolean()
  @Equals(true)
  termsAccepted!: boolean;

  @ApiProperty({ minLength: 12, maxLength: 128, format: 'password' })
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({
    minLength: 20,
    maxLength: 20,
    description: 'Optional direct inviter code from an existing HBN member.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[A-F0-9]{20}$/i)
  referralCode?: string;
}

export class VerifyEmailDto {
  @ApiProperty({ example: 'member@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '123456', minLength: 6, maxLength: 6 })
  @Matches(/^\d{6}$/)
  code!: string;
}

export class LoginDto {
  @ApiProperty({ example: 'member@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ format: 'password' })
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  @Length(40, 200)
  refreshToken!: string;
}

export class EmailDto {
  @ApiProperty({ example: 'member@example.com' })
  @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'member@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: '123456', minLength: 6, maxLength: 6 })
  @Matches(/^\d{6}$/)
  code!: string;

  @ApiProperty({ minLength: 12, maxLength: 128, format: 'password' })
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  newPassword!: string;
}

export class ChangePasswordDto {
  @ApiProperty({ format: 'password' })
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword!: string;

  @ApiProperty({ minLength: 12, maxLength: 128, format: 'password' })
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  newPassword!: string;
}
