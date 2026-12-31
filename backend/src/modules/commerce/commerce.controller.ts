import { Body, Controller, ForbiddenException, Get, Headers, Inject, Param, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthGuard } from '../identity/auth.guard';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { SuperAdminGuard } from '../admin/super-admin.guard';
import { MembershipRoleGuard } from '../membership/membership-role.guard';
import { CommerceService } from './commerce.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CheckoutDto, CommerceSettingsDto, ConfirmPaymentDto, RefundDto } from './commerce.dto';
type MemberRequest = Request & { user: { id: string } };

@Controller('commerce')
export class CommerceController {
  constructor(@Inject(CommerceService) private readonly commerce: CommerceService) {}
  @Get('catalog') catalog() { return this.commerce.catalog(); }
  @Post('webhook')
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  webhook(@Req() req: RawBodyRequest<Request>, @Headers('x-razorpay-signature') signature?: string,
    @Headers('x-razorpay-event-id') eventId?: string, @Body() payload?: Record<string, unknown>) {
    return this.commerce.webhook(req.rawBody, signature, eventId, payload ?? {});
  }
  @Post('checkout')
  @UseGuards(AuthGuard, MembershipRoleGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  checkout(@Req() req: MemberRequest, @Body() dto: CheckoutDto) {
    return this.commerce.checkout(req.user.id, dto);
  }
  @Get('payments')
  @UseGuards(AuthGuard, MembershipRoleGuard)
  payments(@Req() req: MemberRequest, @Query('before') before?: string) {
    return this.commerce.list(req.user.id, before);
  }
  @Get('payments/:id/receipt')
  @UseGuards(AuthGuard, MembershipRoleGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async receipt(@Req() req: MemberRequest, @Param('id') id: string, @Res() res: Response) {
    const file = await this.commerce.receipt(req.user.id, id);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${file.filename}"`,
      'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    res.send(file.data);
  }
  @Post('payments/:id/sync')
  @UseGuards(AuthGuard, MembershipRoleGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  sync(@Req() req: MemberRequest, @Param('id') id: string) {
    return this.commerce.synchronize(req.user.id, id);
  }
  @Post('payments/:id/confirm')
  @UseGuards(AuthGuard, MembershipRoleGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  confirm(@Req() req: MemberRequest, @Param('id') id: string, @Body() dto: ConfirmPaymentDto) {
    return this.commerce.confirm(req.user.id, id, dto);
  }
  @Post('payments/:id/refund')
  @UseGuards(AuthGuard, MembershipRoleGuard)
  refund(@Req() req: MemberRequest, @Param('id') id: string, @Body() dto: RefundDto) {
    return this.commerce.requestRefund(req.user.id, id, dto);
  }
}

@Controller('admin/commerce')
@UseGuards(AuthGuard, AdminRoleGuard, SuperAdminGuard)
export class CommerceAdminController {
  constructor(@Inject(CommerceService) private readonly commerce: CommerceService) {}
  private actor(req: MemberRequest) {
    if (req.get('X-Client-Type') !== 'browser') throw new ForbiddenException('Browser access required');
    return req.user.id;
  }
  @Get('settings') settings(@Req() req: MemberRequest) {
    this.actor(req); return this.commerce.adminSettings();
  }
  @Patch('settings') update(@Req() req: MemberRequest, @Body() dto: CommerceSettingsDto) {
    return this.commerce.updateConfig(this.actor(req), dto);
  }
  @Post('payments/:id/refund') refund(@Req() req: MemberRequest, @Param('id') id: string) {
    return this.commerce.processRefund(this.actor(req), id);
  }
  @Get('payments') payments(@Req() req: MemberRequest, @Query('before') before?: string) {
    this.actor(req); return this.commerce.adminPayments(before);
  }
  @Get('referrals') referrals(@Req() req: MemberRequest) {
    this.actor(req); return this.commerce.adminReferralSummary();
  }
  @Get('referrals/list') referralCredits(@Req() req: MemberRequest, @Query('before') before?: string) {
    this.actor(req); return this.commerce.adminReferralCredits(before);
  }
}
