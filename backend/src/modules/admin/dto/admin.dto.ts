import { PageDto } from '../../community/community.dto';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const ADMIN_MEMBER_STATUSES = [
  'all',
  'active',
  'pending_verification',
  'suspended',
] as const;

export class AdminMemberListQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(ADMIN_MEMBER_STATUSES)
  status: (typeof ADMIN_MEMBER_STATUSES)[number] = 'all';

  @IsOptional()
  @Matches(/^[A-Za-z0-9_-]{1,512}$/)
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(10)
  @Max(100)
  limit = 25;
}

export class AdminOverviewQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn([7, 30, 90])
  days = 30;
}

export class BusinessQueryDto {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @Matches(/^[a-f0-9]{24}$/i) before?: string;
  @IsIn(['all', 'not_submitted', 'pending', 'verified', 'rejected'])
  status: 'all' | 'not_submitted' | 'pending' | 'verified' | 'rejected' = 'all';
}

export class SocialQueryDto extends PageDto {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
}
