import { Body, Controller, ForbiddenException, Get, Inject, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthGuard } from '../identity/auth.guard';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { MembershipRoleGuard } from '../membership/membership-role.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateRequirementDto, RequirementQueryDto, RespondRequirementDto, ReviewRequirementDto } from './requirement.dto';
import { RequirementService } from './requirement.service';
type AuthRequest = Request & { user: { id: string } };

@Controller('requirements')
export class RequirementController {
  constructor(@Inject(RequirementService) private readonly service: RequirementService) {}
  @Get('public') publicList(@Query() query: RequirementQueryDto) { return this.service.publicList(query); }
  @Get('public/:id') publicOne(@Param('id') id: string) { return this.service.publicOne(id); }
  @Get('mine') @UseGuards(AuthGuard, MembershipRoleGuard)
  mine(@Req() req: AuthRequest, @Query('before') before?: string) { return this.service.mine(req.user.id, before); }
  @Post() @UseGuards(AuthGuard, MembershipRoleGuard) @Throttle({ default: { limit: 5, ttl: 60000 } })
  create(@Req() req: AuthRequest, @Body() dto: CreateRequirementDto) { return this.service.create(req.user.id, dto); }
  @Patch(':id/close') @UseGuards(AuthGuard, MembershipRoleGuard)
  close(@Req() req: AuthRequest, @Param('id') id: string) { return this.service.close(req.user.id, id); }
  @Post(':id/responses') @UseGuards(AuthGuard, MembershipRoleGuard) @Throttle({ default: { limit: 5, ttl: 60000 } })
  respond(@Req() req: AuthRequest, @Param('id') id: string, @Body() dto: RespondRequirementDto) {
    return this.service.respond(req.user.id, id, dto);
  }
  @Get(':id/responses') @UseGuards(AuthGuard, MembershipRoleGuard)
  responses(@Req() req: AuthRequest, @Param('id') id: string, @Query('before') before?: string) {
    return this.service.responsesForOwner(req.user.id, id, before);
  }
}
@Controller('admin/requirements')
@UseGuards(AuthGuard, AdminRoleGuard)
export class RequirementAdminController {
  constructor(@Inject(RequirementService) private readonly service: RequirementService) {}
  private browser(req: AuthRequest) {
    if (req.get('X-Client-Type') !== 'browser') throw new ForbiddenException('Browser access required');
    return req.user.id;
  }
  @Get()
  list(@Req() req: AuthRequest, @Query('status') status?: string, @Query('before') before?: string) {
    this.browser(req); return this.service.adminList(status, before);
  }
  @Post(':id/review')
  review(@Req() req: AuthRequest, @Param('id') id: string, @Body() dto: ReviewRequirementDto) {
    return this.service.review(this.browser(req), id, dto);
  }
}
