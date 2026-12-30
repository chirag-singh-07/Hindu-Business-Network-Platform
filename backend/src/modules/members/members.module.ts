import { blockSchema } from '../community/community.schema';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MembersController } from './members.controller';
import { PublicBusinessesController } from './public-businesses.controller';
import { ReferralsController } from './referrals.controller';
import { MembersRoleGuard } from './members-role.guard';
import { MembersService } from './members.service';
import { IdentityModule } from '../identity/identity.module';
import { MembershipModule } from '../membership/membership.module';
import { User, UserSchema } from '../identity/schemas/user.schema';
import { ReferralCredit, ReferralCreditSchema } from '../commerce/referral-credit.schema';
import {
  BusinessProfile,
  BusinessProfileSchema,
} from './schemas/business-profile.schema';
import {
  MemberProfile,
  MemberProfileSchema,
} from './schemas/member-profile.schema';

@Module({
  imports: [
    IdentityModule,
    MembershipModule,
    MongooseModule.forFeature([
      { name: 'MemberBlock', schema: blockSchema },
      { name: MemberProfile.name, schema: MemberProfileSchema },
      { name: BusinessProfile.name, schema: BusinessProfileSchema },
      { name: User.name, schema: UserSchema },
      { name: ReferralCredit.name, schema: ReferralCreditSchema },
    ]),
  ],
  controllers: [MembersController, PublicBusinessesController, ReferralsController],
  providers: [MembersService, MembersRoleGuard],
})
export class MembersModule {}
