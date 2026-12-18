import { Controller, Get, Inject, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../identity/auth.guard';
import { MembersRoleGuard } from './members-role.guard';
import { MembersService } from './members.service';

type AuthenticatedRequest = Request & { user: { id: string } };

@ApiTags('referrals')
@ApiBearerAuth()
@UseGuards(AuthGuard, MembersRoleGuard)
@Controller('referrals')
export class ReferralsController {
  constructor(@Inject(MembersService) private readonly members: MembersService) {}

  @Get('me')
  @ApiOperation({
    summary: 'Get my direct referral code, link data, and verified registrations',
  })
  getMine(@Req() request: AuthenticatedRequest) {
    return this.members.getReferralDashboard(request.user.id);
  }
}
