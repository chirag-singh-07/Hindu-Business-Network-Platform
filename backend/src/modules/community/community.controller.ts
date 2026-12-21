import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../identity/auth.guard';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { MembersRoleGuard } from '../members/members-role.guard';
import { SuperAdminGuard } from '../admin/super-admin.guard';
import { CommunityService } from './community.service';
import { ModerationService } from './moderation.service';
import { PilotService } from './pilot.service';
import { ReputationService } from './reputation.service';
import { VerificationService } from './verification.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import {
  CampaignDto,
  CampaignListDto,
  CampaignDecisionDto,
  DeliveryEventDto,
  VerificationListDto,
  VerificationDecisionDto,
} from './policy.dto';
// Nest requires class metadata for the global validation pipe.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import {
  PageDto,
  HistoryDto,
  DeviceDto,
  RankingDto,
  PreferencesDto,
  DeletionRequestDto,
  SearchDto,
  MessageDto,
  ReviewDto,
  DraftDto,
  ReportDto,
  DecisionDto,
} from './community.dto';
type Session = { user: { id: string }; headers: Record<string, string> };
@ApiTags('community')
@ApiBearerAuth()
@Controller()
@UseGuards(AuthGuard, MembersRoleGuard)
export class CommunityController {
  constructor(
    @Inject(CommunityService) private readonly api: CommunityService,
    @Inject(ModerationService) private readonly moderation: ModerationService,
    @Inject(PilotService) private readonly pilot: PilotService,
    @Inject(ReputationService) private readonly reputation: ReputationService,
    @Inject(VerificationService)
    private readonly verification: VerificationService,
  ) {}
  @Get('directory') directory(@Req() r: Session, @Query() q: SearchDto) {
    return this.api.directory(r.user.id, q);
  }
  @Get('directory/suggestions') suggestions(
    @Req() r: Session,
    @Query() q: SearchDto,
  ) {
    return this.api.directory(r.user.id, q, true);
  }
  @Get('notifications/preferences') settings(@Req() r: Session) {
    return this.api.settings(r.user.id);
  }
  @Put('notifications/preferences') preferences(
    @Req() r: Session,
    @Body() input: PreferencesDto,
  ) {
    return this.api.settings(r.user.id, input);
  }
  @Get('members/me/deletion-request') deletion(@Req() r: Session) {
    return this.api.deletion(r.user.id);
  }
  @Put('members/me/deletion-request') requestDeletion(
    @Req() r: Session,
    @Body() input: DeletionRequestDto,
  ) {
    return this.api.deletion(r.user.id, input.reason);
  }
  @Delete('members/me/deletion-request') cancelDeletion(@Req() r: Session) {
    return this.api.cancelDeletion(r.user.id);
  }
  @Get('followers') followers(@Req() r: Session, @Query() q: PageDto) {
    return this.api.followList(r.user.id, q, true);
  }
  @Get('following') following(@Req() r: Session, @Query() q: PageDto) {
    return this.api.followList(r.user.id, q, false);
  }
  @Put('following/:peer') follow(
    @Req() r: Session,
    @Param('peer') peer: string,
  ) {
    return this.api.follow(r.user.id, peer, true);
  }
  @Delete('following/:peer') unfollow(
    @Req() r: Session,
    @Param('peer') peer: string,
  ) {
    return this.api.follow(r.user.id, peer, false);
  }
  @Get('blocks') blocks(@Req() r: Session, @Query() q: PageDto) {
    return this.api.listBlocks(r.user.id, q);
  }
  @Put('blocks/:peer') block(@Req() r: Session, @Param('peer') peer: string) {
    return this.api.block(r.user.id, peer, true);
  }
  @Delete('blocks/:peer') unblock(
    @Req() r: Session,
    @Param('peer') peer: string,
  ) {
    return this.api.block(r.user.id, peer, false);
  }
  @Get('conversations') inbox(@Req() r: Session, @Query() q: PageDto) {
    return this.api.inbox(r.user.id, q);
  }
  @Get('conversations/:peer/messages') history(
    @Req() r: Session,
    @Param('peer') peer: string,
    @Query() q: HistoryDto,
  ) {
    return this.api.history(r.user.id, peer, q);
  }
  @Post('conversations/:peer/messages')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  send(
    @Req() r: Session,
    @Param('peer') peer: string,
    @Body() input: MessageDto,
  ) {
    return this.api.send(r.user.id, peer, input);
  }
  @Put('messages/:id/:state') receipt(
    @Req() r: Session,
    @Param('id') id: string,
    @Param('state') state: string,
  ) {
    return this.api.receipt(r.user.id, id, state);
  }
  @Get('notifications/inbox') alerts(@Req() r: Session, @Query() q: PageDto) {
    return this.api.alerts(r.user.id, q);
  }
  @Put('notifications/seen/:id') seen(
    @Req() r: Session,
    @Param('id') id: string,
  ) {
    return this.api.seen(r.user.id, id);
  }
  @Get('notifications/devices') devices(@Req() r: Session) {
    return this.api.devices(r.user.id);
  }
  @Put('notifications/devices')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  registerDevice(@Req() r: Session, @Body() input: DeviceDto) {
    return this.api.registerDevice(r.user.id, input);
  }
  @Delete('notifications/devices/:id') unregister(
    @Req() r: Session,
    @Param('id') id: string,
  ) {
    return this.api.unregister(r.user.id, id);
  }
  @Get('rankings') rankings(@Req() r: Session, @Query() q: RankingDto) {
    return this.api.rankings(r.user.id, q);
  }
  @Get('members/me/stats') async stats(@Req() r: Session) {
    const [stats, current] = await Promise.all([
      this.api.stats(r.user.id),
      this.reputation.current(r.user.id),
    ]);
    return {
      ...stats,
      points: current.total,
      badges: [...stats.badges, ...current.badges],
    };
  }
  @Get('members/:id/stats') peerStats(
    @Req() r: Session,
    @Param('id') id: string,
  ) {
    return this.api.peerStats(r.user.id, id);
  }
  @Get('members/me/reputation') reputationHistory(
    @Req() r: Session,
    @Query() q: PageDto,
  ) {
    return this.reputation.history(r.user.id, q);
  }
  @Get('members/me/verification') verificationStatus(@Req() r: Session) {
    return this.verification.status(r.user.id);
  }
  @Post('members/me/verification') submitProfile(@Req() r: Session) {
    return this.verification.submit(r.user.id);
  }
  @Post('ads/campaigns') submitCampaign(
    @Req() r: Session,
    @Body() input: CampaignDto,
  ) {
    return this.pilot.submit(r.user.id, input);
  }
  @Get('ads/campaigns') campaigns(
    @Req() r: Session,
    @Query() q: CampaignListDto,
  ) {
    return this.pilot.list(q, r.user.id);
  }
  @Post('ads/campaigns/:id/cancel') cancel(
    @Req() r: Session,
    @Param('id') id: string,
  ) {
    return this.pilot.cancel(r.user.id, id);
  }
  @Post('ads/serve') serve(@Req() r: Session) {
    return this.pilot.serve(r.user.id);
  }
  @Post('ads/deliveries/:id/events') record(
    @Req() r: Session,
    @Param('id') id: string,
    @Body() input: DeliveryEventDto,
  ) {
    return this.pilot.record(r.user.id, id, input);
  }
  @Get('notifications') notifications(@Req() r: Session) {
    return this.api.notifications(r.user.id);
  }
  @Post('reviews/:subject') review(
    @Req() r: Session,
    @Param('subject') subject: string,
    @Body() input: ReviewDto,
  ) {
    return this.api.review(r.user.id, subject, input);
  }
  @Get('reviews/:subject') reviewsFor(
    @Req() r: Session,
    @Param('subject') subject: string,
    @Query() q: PageDto,
  ) {
    return this.api.reputation(r.user.id, subject, q);
  }
  @Delete('reviews/:id') withdraw(@Req() r: Session, @Param('id') id: string) {
    return this.api.withdraw(r.user.id, id);
  }
  @Post('reports')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  report(@Req() r: Session, @Body() input: ReportDto) {
    return this.moderation.file(r.user.id, input);
  }
  @Get('ads/drafts') drafts(@Req() r: Session, @Query() q: PageDto) {
    return this.api.draftsFor(r.user.id, q);
  }
  @Post('ads/drafts') draft(@Req() r: Session, @Body() input: DraftDto) {
    return this.api.save(r.user.id, input);
  }
  @Put('ads/drafts/:id') edit(
    @Req() r: Session,
    @Param('id') id: string,
    @Body() input: DraftDto,
  ) {
    return this.api.save(r.user.id, input, id);
  }
  @Delete('ads/drafts/:id') discard(
    @Req() r: Session,
    @Param('id') id: string,
  ) {
    return this.api.discard(r.user.id, id);
  }
}
@ApiTags('moderation')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AuthGuard, AdminRoleGuard, SuperAdminGuard)
export class ModerationController {
  constructor(
    @Inject(CommunityService) private readonly community: CommunityService,
    @Inject(ModerationService) private readonly api: ModerationService,
    @Inject(PilotService) private readonly pilot: PilotService,
    @Inject(VerificationService)
    private readonly verification: VerificationService,
  ) {}
  private actor(r: Session) {
    if (r.headers['x-client-type'] !== 'browser')
      throw new ForbiddenException('Browser client required');
    return r.user.id;
  }
  @Get('verifications') verifications(
    @Req() r: Session,
    @Query() q: VerificationListDto,
  ) {
    this.actor(r);
    return this.verification.queue(q);
  }
  @Patch('verifications/:id') verify(
    @Req() r: Session,
    @Param('id') id: string,
    @Body() input: VerificationDecisionDto,
  ) {
    return this.verification.decide(this.actor(r), id, input);
  }
  @Get('ads/campaigns') campaigns(
    @Req() r: Session,
    @Query() q: CampaignListDto,
  ) {
    this.actor(r);
    return this.pilot.list(q);
  }
  @Patch('ads/campaigns/:id') decideCampaign(
    @Req() r: Session,
    @Param('id') id: string,
    @Body() input: CampaignDecisionDto,
  ) {
    return this.pilot.decide(this.actor(r), id, input);
  }
  @Get('deletion-requests') deletionRequests(
    @Req() r: Session,
    @Query() q: PageDto,
  ) {
    this.actor(r);
    return this.community.deletionQueue(q);
  }
  @Get('reports') queue(@Req() r: Session, @Query() q: PageDto) {
    this.actor(r);
    return this.api.queue(q);
  }
  @Get('reports/:id') view(@Req() r: Session, @Param('id') id: string) {
    return this.api.evidence(this.actor(r), id);
  }
  @Patch('reports/:id') decide(
    @Req() r: Session,
    @Param('id') id: string,
    @Body() input: DecisionDto,
  ) {
    return this.api.decide(this.actor(r), id, input);
  }
  @Get('audit') audit(@Req() r: Session, @Query() q: PageDto) {
    this.actor(r);
    return this.api.audit(q);
  }
}
