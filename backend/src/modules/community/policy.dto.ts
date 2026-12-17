import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsMongoId,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { PageDto } from './community.dto';
import { BusinessVerificationStatus } from '../members/schemas/business-profile.schema';

class RationaleDto {
  @ApiProperty({ maxLength: 500 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(500)
  reason!: string;
}
export class VerificationDecisionDto extends RationaleDto {
  @ApiProperty({ enum: ['approve', 'reject', 'revoke'] })
  @IsIn(['approve', 'reject', 'revoke'])
  action!: 'approve' | 'reject' | 'revoke';
}
export class VerificationListDto extends PageDto {
  @ApiPropertyOptional()
  @IsIn(['pending', 'verified', 'rejected'])
  status: BusinessVerificationStatus = BusinessVerificationStatus.Pending;
}
export class CampaignDto {
  @ApiProperty() @IsMongoId() draftId!: string;
  @ApiProperty() @IsUUID() clientId!: string;
  @ApiProperty()
  @IsISO8601({ strict: true })
  @Matches(/T\d\d:\d\d.*Z$/)
  startsAt!: string;
  @ApiProperty()
  @IsISO8601({ strict: true })
  @Matches(/T\d\d:\d\d.*Z$/)
  endsAt!: string;
}
export class CampaignDecisionDto extends RationaleDto {
  @ApiProperty({ enum: ['approve', 'reject', 'pause', 'resume'] })
  @IsIn(['approve', 'reject', 'pause', 'resume'])
  action!: 'approve' | 'reject' | 'pause' | 'resume';
  @ApiProperty() @IsInt() @Min(1) revision!: number;
}
export class CampaignListDto extends PageDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(['pending', 'approved', 'paused'])
  status?: 'pending' | 'approved' | 'paused';
}
export class DeliveryEventDto {
  @ApiProperty({ enum: ['impression', 'click'] })
  @IsIn(['impression', 'click'])
  event!: 'impression' | 'click';
}
