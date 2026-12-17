import { ManagementController } from './management.controller';
import { AccessController } from './access.controller';
import { AccessService } from './access.service';
import { ManagementService } from './management.service';
import { MembershipModule } from '../membership/membership.module';
import { InsightsService } from './insights.service';
import { models } from '../community/community.schema';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import {
  AuthSession,
  AuthSessionSchema,
} from '../identity/schemas/auth-session.schema';
import { User, UserSchema } from '../identity/schemas/user.schema';
import {
  BusinessProfile,
  BusinessProfileSchema,
} from '../members/schemas/business-profile.schema';
import {
  MemberProfile,
  MemberProfileSchema,
} from '../members/schemas/member-profile.schema';
import {
  PostComment,
  PostCommentSchema,
} from '../social/schemas/post-comment.schema';
import {
  PostReaction,
  PostReactionSchema,
} from '../social/schemas/post-reaction.schema';
import { Post, PostSchema } from '../social/schemas/post.schema';
import {
  Connection,
  ConnectionSchema,
} from '../connections/schemas/connection.schema';
import {
  Subscription,
  SubscriptionSchema,
} from '../membership/schemas/subscription.schema';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import {
  AdminAuditLog,
  AdminAuditLogSchema,
} from './schemas/admin-audit-log.schema';
import { SuperAdminGuard } from './super-admin.guard';

@Module({
  imports: [
    IdentityModule,
    MembershipModule,
    MongooseModule.forFeature([
      ...models,
      { name: User.name, schema: UserSchema },
      { name: AuthSession.name, schema: AuthSessionSchema },
      { name: MemberProfile.name, schema: MemberProfileSchema },
      { name: BusinessProfile.name, schema: BusinessProfileSchema },
      { name: Post.name, schema: PostSchema },
      { name: PostComment.name, schema: PostCommentSchema },
      { name: PostReaction.name, schema: PostReactionSchema },
      { name: Connection.name, schema: ConnectionSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: AdminAuditLog.name, schema: AdminAuditLogSchema },
    ]),
  ],
  controllers: [AdminController, ManagementController, AccessController],
  providers: [ManagementService, InsightsService, AdminService, SuperAdminGuard, AccessService],
})
export class AdminModule {}
