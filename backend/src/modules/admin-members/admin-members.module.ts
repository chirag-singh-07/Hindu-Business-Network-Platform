import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { User, UserSchema } from '../identity/schemas/user.schema';
import {
  BusinessProfile,
  BusinessProfileSchema,
} from '../members/schemas/business-profile.schema';
import {
  MemberProfile,
  MemberProfileSchema,
} from '../members/schemas/member-profile.schema';
import { AdminMembersController } from './admin-members.controller';
import { AdminMembersService } from './admin-members.service';

@Module({
  imports: [
    IdentityModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: MemberProfile.name, schema: MemberProfileSchema },
      { name: BusinessProfile.name, schema: BusinessProfileSchema },
    ]),
  ],
  controllers: [AdminMembersController],
  providers: [AdminMembersService],
})
export class AdminMembersModule {}
