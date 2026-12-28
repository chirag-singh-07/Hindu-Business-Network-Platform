import { Body, Controller, ForbiddenException, Get, Inject, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthGuard } from '../identity/auth.guard';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { ConnectionsRoleGuard } from '../connections/connections-role.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { AdminEducationPageDto, CreateEducationDto, EducationPageDto, ReviewEducationDto } from './education.dto';
import { EducationService } from './education.service';

type SessionRequest = Request & { user: { id: string } };
@Controller('education')
@UseGuards(AuthGuard, ConnectionsRoleGuard)
export class EducationController {
  constructor(@Inject(EducationService) private readonly service: EducationService) {}
  @Post() @Throttle({ default: { limit: 5, ttl: 60000 } })
  submit(@Req() req: SessionRequest, @Body() dto: CreateEducationDto) { return this.service.submit(req.user.id, dto); }
  @Get('me') mine(@Req() req: SessionRequest, @Query() query: EducationPageDto) { return this.service.mine(req.user.id, query.before); }
  @Get('progress') progress(@Req() req: SessionRequest) { return this.service.progress(req.user.id); }
}
@Controller('admin/education')
@UseGuards(AuthGuard, AdminRoleGuard)
export class EducationAdminController {
  constructor(@Inject(EducationService) private readonly service: EducationService) {}
  private browser(req: SessionRequest) {
    if (req.get('X-Client-Type') !== 'browser') throw new ForbiddenException('Browser access required');
    return req.user.id;
  }
  @Get() list(@Req() req: SessionRequest, @Query() query: AdminEducationPageDto) {
    this.browser(req); return this.service.adminList(query);
  }
  @Patch(':id/review') review(@Req() req: SessionRequest, @Param('id') id: string, @Body() dto: ReviewEducationDto) {
    return this.service.review(this.browser(req), id, dto);
  }
}
