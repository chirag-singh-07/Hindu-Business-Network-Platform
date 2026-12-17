import {
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { AuthGuard } from '../identity/auth.guard';
import type { UserRole } from '../identity/schemas/user.schema';
// Nest reads the DTO classes from emitted parameter metadata for validation.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import {
  AdminMemberListQueryDto,
  AdminOverviewQueryDto,
  BusinessQueryDto,
  SocialQueryDto,
} from './dto/admin.dto';
import { InsightsService } from './insights.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { PageDto } from '../community/community.dto';
import { AdminService } from './admin.service';
import { SuperAdminGuard } from './super-admin.guard';

type AdminRequest = Request & {
  user: { id: string; role: UserRole };
};

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AuthGuard, AdminRoleGuard)
export class AdminController {
  @Get('capabilities')
  capabilities(@Req() request: AdminRequest) {
    this.assertBrowser(request);
    const elevated = request.user.role === 'super_admin';
    return {
      role: request.user.role,
      readAnalytics: true, readDirectories: true,
      manageAccounts: elevated, manageContent: elevated,
      reviewBusinesses: elevated, moderateCampaigns: elevated,
      reviewReports: elevated, readAudit: elevated,
      manageBilling: false, manageSuperAdmins: false,
    };
  }
  constructor(
    @Inject(AdminService) private readonly admin: AdminService,
    @Inject(InsightsService) private readonly insights: InsightsService,
  ) {}
  @Get('messaging')
  @ApiOperation({ summary: 'Read delivery and read receipts by UTC send date' })
  messaging(
    @Req() request: AdminRequest,
    @Query() query: AdminOverviewQueryDto,
  ) {
    this.assertBrowser(request);
    return this.insights.messaging(query.days);
  }
  @Get('reviews')
  @ApiOperation({ summary: 'Read daily rating distributions' })
  ratings(@Req() request: AdminRequest, @Query() query: AdminOverviewQueryDto) {
    this.assertBrowser(request);
    return this.insights.ratings(query.days);
  }
  @Get('ad-drafts')
  @ApiOperation({ summary: 'Read ad draft creation and edit counts' })
  advertising(
    @Req() request: AdminRequest,
    @Query() query: AdminOverviewQueryDto,
  ) {
    this.assertBrowser(request);
    return this.insights.advertising(query.days);
  }
  @Get('members/:id/entitlements')
  @ApiOperation({
    summary: 'Inspect the member subscription and effective entitlements',
  })
  access(@Req() request: AdminRequest, @Param('id') id: string) {
    this.assertBrowser(request);
    return this.insights.access(id);
  }
  @Get('posts')
  @ApiOperation({
    summary: 'Search published public posts with comment and like counts',
  })
  feed(@Req() request: AdminRequest, @Query() query: SocialQueryDto) {
    this.assertBrowser(request);
    return this.insights.feed(query);
  }
  @Get('posts/:id/comments')
  @ApiOperation({ summary: 'Read published replies on a public post' })
  replies(
    @Req() request: AdminRequest,
    @Param('id') id: string,
    @Query() query: PageDto,
  ) {
    this.assertBrowser(request);
    return this.insights.replies(id, query);
  }

  @Get('businesses')
  @ApiOperation({
    summary:
      'Search business profiles by name, industry and verification status',
  })
  businesses(@Query() query: BusinessQueryDto, @Req() request: AdminRequest) {
    this.assertBrowser(request);
    return this.admin.businesses(query);
  }

  @Get('overview')
  @ApiOperation({ summary: 'Read aggregate platform overview metrics' })
  async getOverview(
    @Query() query: AdminOverviewQueryDto,
    @Req() request: AdminRequest,
  ) {
    this.assertBrowser(request);
    const now = new Date();
    const [accounts, community] = await Promise.all([
      this.admin.getOverview(query.days, now),
      this.insights.summary(query.days, now),
    ]);
    return { ...accounts, ...community };
  }

  @Get('members/cursor')
  @ApiOperation({ summary: 'List members using a privacy-limited projection' })
  listMembers(
    @Query() query: AdminMemberListQueryDto,
    @Req() request: AdminRequest,
  ) {
    this.assertBrowser(request);
    return this.admin.listMembers(query);
  }

  @Delete('members/:memberId')
  @UseGuards(SuperAdminGuard)
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary:
      'Delete a member account, redact personal data, revoke sessions, and audit the action',
  })
  deleteMember(
    @Param('memberId') memberId: string,
    @Req() request: AdminRequest,
  ) {
    this.assertBrowser(request);
    return this.admin.deleteMember(memberId, request.user.id);
  }

  private assertBrowser(request: Request): void {
    if (request.headers['x-client-type'] !== 'browser') {
      throw new ForbiddenException('Browser client required');
    }
  }
}
