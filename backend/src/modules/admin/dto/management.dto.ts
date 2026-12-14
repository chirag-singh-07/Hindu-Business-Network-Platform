import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

export class AddMemberDto {
  @ApiProperty() @IsEmail() @MaxLength(254) email!: string;
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(60) firstName!: string;
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(60) lastName!: string;
}
export class AddPostDto {
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(3000) content!: string;
}
export class AddCommentDto {
  @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(2000) content!: string;
}
