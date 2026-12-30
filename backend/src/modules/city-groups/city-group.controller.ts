import { Body, Controller, Delete, ForbiddenException, Get, Inject, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthGuard } from '../identity/auth.guard';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { ConnectionsRoleGuard } from '../connections/connections-role.guard';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CityEventStatusDto, CityGroupQueryDto, CityGroupStatusDto, CreateCityEventDto, CreateCityGroupDto } from './city-group.dto';
import { CityGroupService } from './city-group.service';

type SessionRequest = Request & { user: { id: string } };
@Controller('city-groups')
export class CityGroupController {
  constructor(@Inject(CityGroupService) private readonly service: CityGroupService) {}
  @Get('public') publicGroups(@Query() query: CityGroupQueryDto) { return this.service.publicGroups(query); }
  @Get('public/events/:eventId') publicEvent(@Param('eventId') eventId: string) { return this.service.publicEvent(eventId); }
  @Get('public/:groupId/events') publicEvents(@Param('groupId') groupId: string, @Query('before') before?: string) { return this.service.publicEvents(groupId, before); }
  @Get('public/:slug') publicGroup(@Param('slug') slug: string) { return this.service.publicGroup(slug); }
  @Get('me/rsvps') @UseGuards(AuthGuard, ConnectionsRoleGuard)
  myRsvps(@Req() req: SessionRequest, @Query('before') before?: string) { return this.service.myRsvps(req.user.id, before); }
  @Get('me') @UseGuards(AuthGuard, ConnectionsRoleGuard)
  mine(@Req() req: SessionRequest, @Query('before') before?: string) { return this.service.myGroups(req.user.id, before); }
  @Post(':groupId/join') @UseGuards(AuthGuard, ConnectionsRoleGuard) @Throttle({ default: { limit: 10, ttl: 60000 } })
  join(@Req() req: SessionRequest, @Param('groupId') groupId: string) { return this.service.join(req.user.id, groupId); }
  @Delete(':groupId/join') @UseGuards(AuthGuard, ConnectionsRoleGuard)
  leave(@Req() req: SessionRequest, @Param('groupId') groupId: string) { return this.service.leave(req.user.id, groupId); }
  @Post('events/:eventId/rsvp') @UseGuards(AuthGuard, ConnectionsRoleGuard) @Throttle({ default: { limit: 10, ttl: 60000 } })
  rsvp(@Req() req: SessionRequest, @Param('eventId') eventId: string) { return this.service.rsvp(req.user.id, eventId); }
  @Delete('events/:eventId/rsvp') @UseGuards(AuthGuard, ConnectionsRoleGuard)
  cancel(@Req() req: SessionRequest, @Param('eventId') eventId: string) { return this.service.cancelRsvp(req.user.id, eventId); }
}

@Controller('admin/city-groups')
@UseGuards(AuthGuard, AdminRoleGuard)
export class CityGroupAdminController {
  constructor(@Inject(CityGroupService) private readonly service: CityGroupService) {}
  private browser(req: SessionRequest) {
    if (req.get('X-Client-Type') !== 'browser') throw new ForbiddenException('Browser access required');
    return req.user.id;
  }
  @Get() list(@Req() req: SessionRequest, @Query('before') before?: string) { this.browser(req); return this.service.adminGroups(before); }
  @Post() create(@Req() req: SessionRequest, @Body() dto: CreateCityGroupDto) { return this.service.createGroup(this.browser(req), dto); }
  @Patch(':groupId/status') status(@Req() req: SessionRequest, @Param('groupId') groupId: string, @Body() dto: CityGroupStatusDto) {
    this.browser(req); return this.service.groupStatus(groupId, dto.status);
  }
  @Get(':groupId/events') events(@Req() req: SessionRequest, @Param('groupId') groupId: string, @Query('before') before?: string) {
    this.browser(req); return this.service.adminEvents(groupId, before);
  }
  @Get(':groupId/report') report(@Req() req: SessionRequest, @Param('groupId') groupId: string) {
    this.browser(req); return this.service.groupReport(groupId);
  }
  @Post(':groupId/events') createEvent(@Req() req: SessionRequest, @Param('groupId') groupId: string, @Body() dto: CreateCityEventDto) {
    return this.service.createEvent(this.browser(req), groupId, dto);
  }
  @Patch('events/:eventId/status') eventStatus(@Req() req: SessionRequest, @Param('eventId') eventId: string, @Body() dto: CityEventStatusDto) {
    this.browser(req); return this.service.eventStatus(eventId, dto.status);
  }
  @Get('events/:eventId/rsvps') rsvps(@Req() req: SessionRequest, @Param('eventId') eventId: string, @Query('before') before?: string) {
    this.browser(req); return this.service.adminRsvps(eventId, before);
  }
  @Post('events/:eventId/reminder') reminder(@Req() req: SessionRequest, @Param('eventId') eventId: string) {
    this.browser(req); return this.service.remindAttendees(eventId);
  }
  @Post('events/:eventId/check-in/:memberId') checkIn(@Req() req: SessionRequest, @Param('eventId') eventId: string, @Param('memberId') memberId: string) {
    return this.service.checkIn(this.browser(req), eventId, memberId);
  }
}
