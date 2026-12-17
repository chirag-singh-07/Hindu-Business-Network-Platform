import {
  Header,
  UploadedFile,
  UseInterceptors,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Put,
  Post as HttpPost,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiConsumes,
  ApiBody,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Photo } from './post-image';
import type { Request } from 'express';
import { AuthGuard } from '../identity/auth.guard';
import {
  CreatePostCommentDto,
  CreatePostDto,
  FeedQueryDto,
  UpdatePostCommentDto,
  UpdatePostDto,
} from './dto/post.dto';
import { SocialMemberGuard } from './social-member.guard';
import { SocialService } from './social.service';

type AuthenticatedRequest = Request & { user: { id: string } };

@ApiTags('social')
@Controller('posts')
export class SocialController {
  constructor(@Inject(SocialService) private readonly social: SocialService) {}

  @Get('public')
  @ApiQuery({ type: FeedQueryDto })
  @ApiOperation({ summary: 'Read the cursor-paginated public post feed' })
  getPublicFeed(@Query() query: FeedQueryDto) {
    return this.social.getPublicFeed(query);
  }

  @Get('public/:postId')
  @ApiOperation({ summary: 'Read a single public post' })
  getPublicPost(@Param('postId') postId: string) {
    return this.social.getPublicPost(postId);
  }

  @Get('public/:postId/comments')
  @ApiQuery({ type: FeedQueryDto })
  @ApiOperation({ summary: 'Read comments on a public post' })
  getPublicComments(
    @Param('postId') postId: string,
    @Query() query: FeedQueryDto,
  ) {
    return this.social.getPublicComments(postId, query);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard, SocialMemberGuard)
  @Get('saved')
  saved(@Req() r: AuthenticatedRequest, @Query() q: FeedQueryDto) {
    return this.social.saved(r.user.id, q);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard, SocialMemberGuard)
  @Get('author/:id')
  author(
    @Req() r: AuthenticatedRequest,
    @Param('id') id: string,
    @Query() q: FeedQueryDto,
  ) {
    return this.social.authorFeed(r.user.id, id, q);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard, SocialMemberGuard)
  @Put(':postId/save')
  save(@Req() r: AuthenticatedRequest, @Param('postId') id: string) {
    return this.social.bookmark(r.user.id, id, true);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard, SocialMemberGuard)
  @Delete(':postId/save')
  unsave(@Req() r: AuthenticatedRequest, @Param('postId') id: string) {
    return this.social.bookmark(r.user.id, id, false);
  }

  @ApiBearerAuth()
  @Get('feed')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiQuery({ type: FeedQueryDto })
  @ApiOperation({ summary: 'Read public and member-only posts' })
  getMemberFeed(
    @Req() request: AuthenticatedRequest,
    @Query() query: FeedQueryDto,
  ) {
    return this.social.getMemberFeed(query, request.user.id);
  }

  @ApiBearerAuth()
  @HttpPost()
  @UseGuards(AuthGuard, SocialMemberGuard)
  @UseInterceptors(
    FileInterceptor('image', {
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 2,
        fieldSize: 16000,
      },
    }),
  )
  @ApiExtraModels(CreatePostDto)
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['content'],
      properties: {
        content: { type: 'string', maxLength: 3000 },
        visibility: { type: 'string', enum: ['public', 'members'] },
        image: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Create a post with an optional image' })
  createPost(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreatePostDto,
    @UploadedFile() photo?: Photo,
  ) {
    return this.social.createPost(request.user.id, body, photo);
  }
  @Get('public/:postId/image')
  @Header('Cache-Control', 'private, no-store')
  publicImage(@Param('postId') id: string) {
    return this.social.photo(id, true);
  }
  @Get(':postId/image')
  @ApiBearerAuth()
  @UseGuards(AuthGuard, SocialMemberGuard)
  @Header('Cache-Control', 'private, no-store')
  image(@Param('postId') id: string) {
    return this.social.photo(id, false);
  }

  @ApiBearerAuth()
  @Get(':postId')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiOperation({ summary: 'Read a public or member-only post' })
  getMemberPost(
    @Req() request: AuthenticatedRequest,
    @Param('postId') postId: string,
  ) {
    return this.social.getMemberPost(postId, request.user.id);
  }

  @ApiBearerAuth()
  @Patch(':postId')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiBody({ type: UpdatePostDto })
  @ApiOperation({ summary: 'Edit a post owned by the signed-in member' })
  updatePost(
    @Req() request: AuthenticatedRequest,
    @Param('postId') postId: string,
    @Body() body: UpdatePostDto,
  ) {
    return this.social.updatePost(request.user.id, postId, body);
  }

  @ApiBearerAuth()
  @Delete(':postId')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiOperation({ summary: 'Soft-delete a post owned by the signed-in member' })
  deletePost(
    @Req() request: AuthenticatedRequest,
    @Param('postId') postId: string,
  ) {
    return this.social.deletePost(request.user.id, postId);
  }

  @ApiBearerAuth()
  @Get(':postId/comments')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiQuery({ type: FeedQueryDto })
  @ApiOperation({ summary: 'Read comments on a post visible to the member' })
  getMemberComments(
    @Req() request: AuthenticatedRequest,
    @Param('postId') postId: string,
    @Query() query: FeedQueryDto,
  ) {
    return this.social.getMemberComments(postId, query, request.user.id);
  }

  @ApiBearerAuth()
  @HttpPost(':postId/comments')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiBody({ type: CreatePostCommentDto })
  @ApiOperation({ summary: 'Comment on a visible post' })
  createComment(
    @Req() request: AuthenticatedRequest,
    @Param('postId') postId: string,
    @Body() body: CreatePostCommentDto,
  ) {
    return this.social.createComment(request.user.id, postId, body);
  }

  @ApiBearerAuth()
  @Patch('comments/:commentId')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiBody({ type: UpdatePostCommentDto })
  @ApiOperation({ summary: 'Edit a comment owned by the signed-in member' })
  updateComment(
    @Req() request: AuthenticatedRequest,
    @Param('commentId') commentId: string,
    @Body() body: UpdatePostCommentDto,
  ) {
    return this.social.updateComment(request.user.id, commentId, body);
  }

  @ApiBearerAuth()
  @Delete('comments/:commentId')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiOperation({
    summary: 'Soft-delete a comment owned by the signed-in member',
  })
  deleteComment(
    @Req() request: AuthenticatedRequest,
    @Param('commentId') commentId: string,
  ) {
    return this.social.deleteComment(request.user.id, commentId);
  }

  @ApiBearerAuth()
  @Get(':postId/likes')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiQuery({ type: FeedQueryDto })
  @ApiOperation({
    summary: 'List members with visible profiles who liked a published post',
  })
  likes(
    @Req() request: AuthenticatedRequest,
    @Param('postId') postId: string,
    @Query() query: FeedQueryDto,
  ) {
    return this.social.listLikes(postId, request.user.id, query);
  }

  @ApiBearerAuth()
  @HttpPost(':postId/reaction')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiOperation({ summary: 'Like a visible post; repeated likes are safe' })
  likePost(
    @Req() request: AuthenticatedRequest,
    @Param('postId') postId: string,
  ) {
    return this.social.likePost(request.user.id, postId);
  }

  @ApiBearerAuth()
  @Delete(':postId/reaction')
  @UseGuards(AuthGuard, SocialMemberGuard)
  @ApiOperation({ summary: 'Remove the signed-in member’s post like' })
  unlikePost(
    @Req() request: AuthenticatedRequest,
    @Param('postId') postId: string,
  ) {
    return this.social.unlikePost(request.user.id, postId);
  }
}
