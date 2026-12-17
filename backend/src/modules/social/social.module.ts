import {
  MemberProfile,
  MemberProfileSchema,
} from '../members/schemas/member-profile.schema';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { SocialController } from './social.controller';
import { SocialMemberGuard } from './social-member.guard';
import { SocialService } from './social.service';
import { savedPostSchema } from './schemas/saved-post.schema';
import { PostComment, PostCommentSchema } from './schemas/post-comment.schema';
import {
  PostReaction,
  PostReactionSchema,
} from './schemas/post-reaction.schema';
import { Post, PostSchema } from './schemas/post.schema';

@Module({
  imports: [
    IdentityModule,
    MongooseModule.forFeature([
      { name: 'SavedPost', schema: savedPostSchema },
      { name: MemberProfile.name, schema: MemberProfileSchema },
      { name: Post.name, schema: PostSchema },
      { name: PostComment.name, schema: PostCommentSchema },
      { name: PostReaction.name, schema: PostReactionSchema },
    ]),
  ],
  controllers: [SocialController],
  providers: [SocialService, SocialMemberGuard],
})
export class SocialModule {}
