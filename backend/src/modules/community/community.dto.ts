import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  IsUrl,
} from 'class-validator';

export class PageDto {
  @ApiPropertyOptional() @IsOptional() @IsMongoId() before?: string;
  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}
export class SearchDto extends PageDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) q?: string;
}
export class MessageDto {
  @ApiProperty() @IsUUID() clientId!: string;
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(2000) text!: string;
}
export class ReviewDto {
  @ApiProperty() @IsInt() @Min(1) @Max(5) rating!: number;
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(1000) text!: string;
}
export class ReportDto {
  @ApiProperty() @IsIn(['post', 'comment', 'review', 'message']) kind!:
    'post' | 'comment' | 'review' | 'message';
  @ApiProperty() @IsMongoId() targetId!: string;
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(500) reason!: string;
}
export class DecisionDto {
  @ApiProperty() @IsIn(['dismiss', 'remove']) action!: 'dismiss' | 'remove';
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(500) reason!: string;
}
export class DraftDto {
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(100) title!: string;
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(500) copy!: string;
  @ApiProperty()
  @IsString()
  @MaxLength(2048)
  @IsUrl({ protocols: ['https'], require_protocol: true, disallow_auth: true })
  url!: string;
}
