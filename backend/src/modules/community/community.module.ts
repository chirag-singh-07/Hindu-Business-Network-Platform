import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { MembershipModule } from '../membership/membership.module';
import { User, UserSchema } from '../identity/schemas/user.schema';
import {
  Connection,
  ConnectionSchema,
} from '../connections/schemas/connection.schema';
import {
  MemberProfile,
  MemberProfileSchema,
} from '../members/schemas/member-profile.schema';
import { MembersRoleGuard } from '../members/members-role.guard';
import { Post, PostSchema } from '../social/schemas/post.schema';
import {
  PostComment,
  PostCommentSchema,
} from '../social/schemas/post-comment.schema';
import {
  AdminAuditLog,
  AdminAuditLogSchema,
} from '../admin/schemas/admin-audit-log.schema';
import { SuperAdminGuard } from '../admin/super-admin.guard';
import { models } from './community.schema';
import {
  CommunityController,
  ModerationController,
} from './community.controller';
import { CommunityService } from './community.service';
import { ModerationService } from './moderation.service';
@Module({
  imports: [
    IdentityModule,
    MembershipModule,
    MongooseModule.forFeature([
      ...models,
      { name: Connection.name, schema: ConnectionSchema },
      { name: User.name, schema: UserSchema },
      { name: MemberProfile.name, schema: MemberProfileSchema },
      { name: Post.name, schema: PostSchema },
      { name: PostComment.name, schema: PostCommentSchema },
      { name: AdminAuditLog.name, schema: AdminAuditLogSchema },
    ]),
  ],
  controllers: [CommunityController, ModerationController],
  providers: [
    CommunityService,
    ModerationService,
    MembersRoleGuard,
    SuperAdminGuard,
  ],
})
export class CommunityModule {}
