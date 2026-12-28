import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsMongoId, IsOptional, IsString, IsUrl, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const trim = () => Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value);
export class CreateEducationDto {
  @Matches(/^[a-f0-9]{32}$/) clientId!: string;
  @trim() @IsString() @MinLength(8) @MaxLength(160) title!: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) courseDate!: string;
  @IsInt() @Min(1) @Max(10) hours!: number;
  @IsOptional() @trim() @IsUrl({ protocols: ['https'], require_protocol: true, require_tld: true }) @MaxLength(2048) proofUrl?: string;
}
export class EducationPageDto {
  @IsOptional() @IsMongoId() before?: string;
}
export class AdminEducationPageDto extends EducationPageDto {
  @IsOptional() @IsIn(['all', 'pending', 'approved', 'rejected']) status?: 'all' | 'pending' | 'approved' | 'rejected';
}
export class ReviewEducationDto {
  @IsIn(['approved', 'rejected']) status!: 'approved' | 'rejected';
  @IsOptional() @trim() @IsString() @MaxLength(500) reason?: string;
}
