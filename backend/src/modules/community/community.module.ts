import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { MembershipModule } from '../membership/membership.module';
import { User, UserSchema } from '../identity/schemas/user.schema';
import { BusinessLead, BusinessLeadSchema } from '../business-leads/business-lead.schema';
import { MemberNotice, MemberNoticeSchema } from './member-notice.schema';
import { Subscription, SubscriptionSchema } from '../membership/schemas/subscription.schema';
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
import { policyModels } from './policy.schema';
import { PilotService } from './pilot.service';
import { ReputationService } from './reputation.service';
import { VerificationService } from './verification.service';
import {
  BusinessProfile,
  BusinessProfileSchema,
} from '../members/schemas/business-profile.schema';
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
      ...policyModels,
      { name: BusinessProfile.name, schema: BusinessProfileSchema },
      { name: Connection.name, schema: ConnectionSchema },
      { name: User.name, schema: UserSchema },
      { name: BusinessLead.name, schema: BusinessLeadSchema },
      { name: MemberNotice.name, schema: MemberNoticeSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: MemberProfile.name, schema: MemberProfileSchema },
      { name: Post.name, schema: PostSchema },
      { name: PostComment.name, schema: PostCommentSchema },
      { name: AdminAuditLog.name, schema: AdminAuditLogSchema },
    ]),
  ],
  controllers: [CommunityController, ModerationController],
  providers: [
    PilotService,
    ReputationService,
    VerificationService,
    CommunityService,
    ModerationService,
    MembersRoleGuard,
    SuperAdminGuard,
  ],
})
export class CommunityModule {}
