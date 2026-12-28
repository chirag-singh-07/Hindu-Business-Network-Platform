import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const trim = () => Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value);
export class CreateBusinessLeadDto {
  @Matches(/^[a-fA-F0-9]{24}$/) recipientId!: string;
  @Matches(/^[a-f0-9]{32}$/) clientId!: string;
  @trim() @IsString() @MinLength(8) @MaxLength(120) title!: string;
  @trim() @IsString() @MinLength(20) @MaxLength(1500) summary!: string;
}
export class ChangeBusinessLeadDto {
  @IsIn(['accepted', 'contacted', 'won', 'lost', 'declined', 'withdrawn']) status!: 'accepted' | 'contacted' | 'won' | 'lost' | 'declined' | 'withdrawn';
}
export class ReviewBusinessLeadDto {
  @IsBoolean() flagged!: boolean;
  @trim() @IsString() @MinLength(5) @MaxLength(500) reason!: string;
}
