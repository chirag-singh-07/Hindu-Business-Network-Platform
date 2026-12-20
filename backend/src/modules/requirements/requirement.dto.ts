import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
const trimmed = () => Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value);

export class RequirementQueryDto {
  @IsOptional() @IsIn(['buy', 'sell', 'supplier']) kind?: 'buy' | 'sell' | 'supplier';
  @IsOptional() @Matches(/^[a-fA-F0-9]{24}$/) before?: string;
}
export class CreateRequirementDto {
  @IsIn(['buy', 'sell', 'supplier']) kind!: 'buy' | 'sell' | 'supplier';
  @trimmed() @IsString() @MinLength(8) @MaxLength(120) title!: string;
  @trimmed() @IsString() @MinLength(20) @MaxLength(3000) description!: string;
  @trimmed() @IsString() @MinLength(2) @MaxLength(80) city!: string;
  @trimmed() @IsString() @MinLength(2) @MaxLength(80) state!: string;
}
export class RespondRequirementDto {
  @trimmed() @IsString() @MinLength(10) @MaxLength(2000) message!: string;
}
export class ReviewRequirementDto {
  @IsIn(['approved', 'rejected']) decision!: 'approved' | 'rejected';
  @trimmed() @IsString() @MinLength(5) @MaxLength(500) reason!: string;
}
