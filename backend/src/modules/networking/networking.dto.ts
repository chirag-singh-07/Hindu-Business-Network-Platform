import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsIn, IsInt, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const trim = () => Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value);
export class CreateMeetingDto {
  @Matches(/^[a-fA-F0-9]{24}$/) peerId!: string;
  @Matches(/^[a-f0-9]{32}$/) clientId!: string;
  @trim() @IsString() @MinLength(8) @MaxLength(160) topic!: string;
  @IsDateString() happenedAt!: string;
}
export class CreateClosedBusinessDto {
  @Matches(/^[a-fA-F0-9]{24}$/) leadId!: string;
  @Matches(/^[a-f0-9]{32}$/) clientId!: string;
  @IsInt() @Min(100) @Max(1_000_000_000_000) amountMinor!: number;
  @IsDateString() occurredAt!: string;
}
export class ReversalDto {
  @trim() @IsString() @MinLength(8) @MaxLength(500) reason!: string;
}
export class MeetingDecisionDto {
  @IsIn(['confirmed', 'declined', 'withdrawn']) status!: 'confirmed' | 'declined' | 'withdrawn';
}
export class DealDecisionDto {
  @IsIn(['confirmed', 'declined', 'withdrawn']) status!: 'confirmed' | 'declined' | 'withdrawn';
}
export class StaffReviewDto {
  @IsBoolean() flagged!: boolean;
  @trim() @IsString() @MinLength(5) @MaxLength(500) reason!: string;
}
