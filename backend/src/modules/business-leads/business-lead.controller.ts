import { Body, Controller, ForbiddenException, Get, Inject, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthGuard } from '../identity/auth.guard';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { ConnectionsRoleGuard } from '../connections/connections-role.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateBusinessLeadDto, ChangeBusinessLeadDto, ReviewBusinessLeadDto } from './business-lead.dto';
import { BusinessLeadService } from './business-lead.service';

type SessionRequest = Request & { user: { id: string } };

@Controller('business-leads')
@UseGuards(AuthGuard, ConnectionsRoleGuard)
export class BusinessLeadController {
  constructor(@Inject(BusinessLeadService) private readonly service: BusinessLeadService) {}
  @Post() @Throttle({ default: { limit: 5, ttl: 60000 } })
  create(@Req() req: SessionRequest, @Body() dto: CreateBusinessLeadDto) { return this.service.create(req.user.id, dto); }
  @Get('sent') sent(@Req() req: SessionRequest, @Query('before') before?: string) { return this.service.list(req.user.id, 'sent', before); }
  @Get('received') received(@Req() req: SessionRequest, @Query('before') before?: string) { return this.service.list(req.user.id, 'received', before); }
  @Get('stats') stats(@Req() req: SessionRequest) { return this.service.stats(req.user.id); }
  @Get(':id') one(@Req() req: SessionRequest, @Param('id') id: string) { return this.service.one(req.user.id, id); }
  @Patch(':id/status') change(@Req() req: SessionRequest, @Param('id') id: string, @Body() dto: ChangeBusinessLeadDto) {
    return this.service.change(req.user.id, id, dto);
  }
}

@Controller('admin/business-leads')
@UseGuards(AuthGuard, AdminRoleGuard)
export class BusinessLeadAdminController {
  constructor(@Inject(BusinessLeadService) private readonly service: BusinessLeadService) {}
  @Get() list(@Req() req: SessionRequest, @Query('before') before?: string) {
    if (req.get('X-Client-Type') !== 'browser') throw new ForbiddenException('Browser access required');
    return this.service.adminList(before);
  }
  @Post(':id/review') review(@Req() req: SessionRequest, @Param('id') id: string, @Body() dto: ReviewBusinessLeadDto) {
    if (req.get('X-Client-Type') !== 'browser') throw new ForbiddenException('Browser access required');
    return this.service.review(req.user.id, id, dto);
  }
}
