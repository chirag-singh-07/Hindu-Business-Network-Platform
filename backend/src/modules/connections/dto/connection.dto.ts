import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsEnum,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export enum ConnectionRequestDirection {
  Incoming = "incoming",
  Outgoing = "outgoing",
}

export class CreateConnectionRequestDto {
  @ApiProperty({ description: "Target member account ID" })
  @IsMongoId()
  targetUserId!: string;
}

export class ConnectionQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @ApiPropertyOptional({ maxLength: 256 })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  cursor?: string;
}

export class ConnectionRequestQueryDto extends ConnectionQueryDto {
  @ApiPropertyOptional({ enum: ConnectionRequestDirection })
  @IsOptional()
  @IsEnum(ConnectionRequestDirection)
  direction = ConnectionRequestDirection.Incoming;
}
