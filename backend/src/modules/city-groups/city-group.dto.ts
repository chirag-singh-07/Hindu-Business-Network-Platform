import { Transform } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsMongoId, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

const trim = () => Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value);
export class CityGroupQueryDto {
  @IsOptional() @trim() @IsString() @MaxLength(80) city?: string;
  @IsOptional() @trim() @IsString() @MaxLength(80) state?: string;
  @IsOptional() @IsMongoId() before?: string;
}
export class CreateCityGroupDto {
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) @MaxLength(100) slug!: string;
  @trim() @IsString() @MinLength(3) @MaxLength(100) title!: string;
  @trim() @IsString() @MinLength(2) @MaxLength(80) city!: string;
  @trim() @IsString() @MinLength(2) @MaxLength(80) state!: string;
  @trim() @IsString() @MinLength(20) @MaxLength(1000) description!: string;
}
export class CityGroupStatusDto { @IsIn(['active', 'paused']) status!: 'active' | 'paused'; }
export class CreateCityEventDto {
  @trim() @IsString() @MinLength(8) @MaxLength(120) title!: string;
  @trim() @IsString() @MinLength(20) @MaxLength(2000) description!: string;
  @trim() @IsString() @MinLength(3) @MaxLength(160) venue!: string;
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
  @IsInt() @Min(1) @Max(1000) capacity!: number;
}
export class CityEventStatusDto { @IsIn(['published', 'cancelled']) status!: 'published' | 'cancelled'; }
