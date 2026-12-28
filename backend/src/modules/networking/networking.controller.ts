import { Body, Controller, ForbiddenException, Get, Inject, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthGuard } from '../identity/auth.guard';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { ConnectionsRoleGuard } from '../connections/connections-role.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateClosedBusinessDto, CreateMeetingDto, DealDecisionDto, MeetingDecisionDto, ReversalDto, StaffReviewDto } from './networking.dto';
import { NetworkingService } from './networking.service';

type SessionRequest = Request & { user: { id: string } };
@Controller('networking')
@UseGuards(AuthGuard, ConnectionsRoleGuard)
export class NetworkingController {
  constructor(@Inject(NetworkingService) private readonly service: NetworkingService) {}
  @Post('meetings') @Throttle({ default: { limit: 5, ttl: 60000 } })
  createMeeting(@Req() req: SessionRequest, @Body() dto: CreateMeetingDto) { return this.service.createMeeting(req.user.id, dto); }
  @Get('meetings') meetings(@Req() req: SessionRequest, @Query('before') before?: string) { return this.service.meetingsFor(req.user.id, before); }
  @Patch('meetings/:id/status') meetingDecision(@Req() req: SessionRequest, @Param('id') id: string, @Body() dto: MeetingDecisionDto) {
    return this.service.changeMeeting(req.user.id, id, dto.status);
  }
  @Post('deals') @Throttle({ default: { limit: 5, ttl: 60000 } })
  createDeal(@Req() req: SessionRequest, @Body() dto: CreateClosedBusinessDto) { return this.service.createDeal(req.user.id, dto); }
  @Get('deals') deals(@Req() req: SessionRequest, @Query('before') before?: string) { return this.service.dealsFor(req.user.id, before); }
  @Patch('deals/:id/status') dealDecision(@Req() req: SessionRequest, @Param('id') id: string, @Body() dto: DealDecisionDto) {
    return this.service.changeDeal(req.user.id, id, dto.status);
  }
  @Post('deals/:id/reverse') reverse(@Req() req: SessionRequest, @Param('id') id: string, @Body() dto: ReversalDto) {
    return this.service.changeDeal(req.user.id, id, 'reversed', dto.reason);
  }
  @Get('stats') stats(@Req() req: SessionRequest) { return this.service.stats(req.user.id); }
}
@Controller('admin/networking')
@UseGuards(AuthGuard, AdminRoleGuard)
export class NetworkingAdminController {
  constructor(@Inject(NetworkingService) private readonly service: NetworkingService) {}
  private browser(req: SessionRequest) {
    if (req.get('X-Client-Type') !== 'browser') throw new ForbiddenException('Browser access required');
    return req.user.id;
  }
  @Get('meetings') meetings(@Req() req: SessionRequest, @Query('before') before?: string) {
    this.browser(req); return this.service.adminMeetings(before);
  }
  @Get('deals') deals(@Req() req: SessionRequest, @Query('before') before?: string) {
    this.browser(req); return this.service.adminDeals(before);
  }
  @Post('deals/:id/review') review(@Req() req: SessionRequest, @Param('id') id: string, @Body() dto: StaffReviewDto) {
    return this.service.reviewDeal(this.browser(req), id, dto);
  }
}
