import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AdminRoleGuard } from '../identity/admin-role.guard';
import { AuthGuard } from '../identity/auth.guard';
import { SuperAdminGuard } from './super-admin.guard';
import { ManagementService } from './management.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { DraftDto, PageDto, ReviewDto } from '../community/community.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { AddCommentDto, AddMemberDto, AddPostDto } from './dto/management.dto';

type StaffRequest = Request & { user: { id: string } };
function actor(req: StaffRequest) {
  if (req.get('X-Client-Type') !== 'browser')
    throw new ForbiddenException('Browser access required');
  return req.user.id;
}

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AuthGuard, AdminRoleGuard, SuperAdminGuard)
export class ManagementController {
  constructor(
    @Inject(ManagementService) private readonly records: ManagementService,
  ) {}
  @Post('members')
  member(@Req() req: StaffRequest, @Body() dto: AddMemberDto) {
    return this.records.member(actor(req), dto);
  }
  @Post('posts')
  post(@Req() req: StaffRequest, @Body() dto: AddPostDto) {
    return this.records.post(actor(req), dto);
  }
  @Delete('posts/:id')
  removePost(@Req() req: StaffRequest, @Param('id') id: string) {
    return this.records.removePost(actor(req), id);
  }
  @Post('posts/:id/comments')
  comment(
    @Req() req: StaffRequest,
    @Param('id') id: string,
    @Body() dto: AddCommentDto,
  ) {
    return this.records.comment(actor(req), id, dto);
  }
  @Delete('posts/:id/comments/:reply')
  removeComment(
    @Req() req: StaffRequest,
    @Param('id') id: string,
    @Param('reply') reply: string,
  ) {
    return this.records.removeComment(actor(req), id, reply);
  }
  @Get('reviews/records')
  reviews(@Req() req: StaffRequest, @Query() q: PageDto) {
    actor(req);
    return this.records.listReviews(q);
  }
  @Get('reviews/records/:id')
  review(@Req() req: StaffRequest, @Param('id') id: string) {
    return this.records.readReview(actor(req), id);
  }
  @Post('members/:id/reviews')
  addReview(
    @Req() req: StaffRequest,
    @Param('id') id: string,
    @Body() dto: ReviewDto,
  ) {
    return this.records.addReview(actor(req), id, dto);
  }
  @Delete('reviews/records/:id')
  removeReview(@Req() req: StaffRequest, @Param('id') id: string) {
    return this.records.removeReview(actor(req), id);
  }
  @Get('ad-drafts/mine')
  drafts(@Req() req: StaffRequest, @Query() q: PageDto) {
    return this.records.listDrafts(actor(req), q);
  }
  @Post('ad-drafts/mine')
  createDraft(@Req() req: StaffRequest, @Body() dto: DraftDto) {
    return this.records.createDraft(actor(req), dto);
  }
  @Delete('ad-drafts/mine/:id')
  removeDraft(@Req() req: StaffRequest, @Param('id') id: string) {
    return this.records.removeDraft(actor(req), id);
  }
}
