import { Body, Controller, ForbiddenException, Get, Inject, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn, IsString, Matches, MaxLength } from 'class-validator';
import { AuthGuard } from '../identity/auth.guard';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { SuperAdminGuard } from './super-admin.guard';
import { AccessService } from './access.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { PageDto } from '../community/community.dto';
export class AccessReasonDto {
 @ApiProperty() @IsString() @Matches(/\S/) @MaxLength(500) reason!:string;
}
export class AccessStatusDto extends AccessReasonDto {
 @ApiProperty({enum:['active','suspended']}) @IsIn(['active','suspended']) status!:'active'|'suspended';
}
type Request={user:{id:string},headers:Record<string,string>};
@ApiTags('admin access')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AuthGuard,AdminRoleGuard,SuperAdminGuard)
export class AccessController {
 constructor(@Inject(AccessService) private readonly access:AccessService){}
 private actor(r:Request){if(r.headers['x-client-type']!=='browser')throw new ForbiddenException('Browser access required');return r.user.id;}
 @Get('staff') staff(@Req() r:Request,@Query() q:PageDto){this.actor(r);return this.access.staff(q);}
 @Get('members/:id') member(@Req() r:Request,@Param('id') id:string){this.actor(r);return this.access.detail(id);}
 @Get('accounts/:id/sessions') sessions(@Req() r:Request,@Param('id') id:string,@Query() q:PageDto){this.actor(r);return this.access.sessions(id,q);}
 @Post('accounts/:id/revoke-sessions') revoke(@Req() r:Request,@Param('id') id:string,@Body() body:AccessReasonDto){return this.access.change(this.actor(r),id,body.reason);}
 @Patch('accounts/:id/status') status(@Req() r:Request,@Param('id') id:string,@Body() body:AccessStatusDto){return this.access.change(this.actor(r),id,body.reason,body.status);}
}

