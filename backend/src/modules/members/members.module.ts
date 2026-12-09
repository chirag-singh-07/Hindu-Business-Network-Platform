import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MembersController } from './members.controller';
import { MembersRoleGuard } from './members-role.guard';
import { MembersService } from './members.service';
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
    MongooseModule.forFeature([
      { name: MemberProfile.name, schema: MemberProfileSchema },
      { name: BusinessProfile.name, schema: BusinessProfileSchema },
    ]),
  ],
  controllers: [MembersController],
  providers: [MembersService, MembersRoleGuard],
})
export class MembersModule {}
