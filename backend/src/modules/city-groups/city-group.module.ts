import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { User, UserSchema } from '../identity/schemas/user.schema';
import { CityGroup, CityGroupSchema, CityGroupMembership, CityGroupMembershipSchema, CityGroupEvent, CityGroupEventSchema, CityGroupEventRsvp, CityGroupEventRsvpSchema } from './city-group.schema';
import { CityGroupController, CityGroupAdminController } from './city-group.controller';
import { CityGroupService } from './city-group.service';
import { MemberNotice, MemberNoticeSchema } from '../community/member-notice.schema';

@Module({
  imports: [IdentityModule, MongooseModule.forFeature([
    { name: User.name, schema: UserSchema },
    { name: CityGroup.name, schema: CityGroupSchema },
    { name: CityGroupMembership.name, schema: CityGroupMembershipSchema },
    { name: CityGroupEvent.name, schema: CityGroupEventSchema },
    { name: CityGroupEventRsvp.name, schema: CityGroupEventRsvpSchema },
    { name: MemberNotice.name, schema: MemberNoticeSchema },
  ])],
  controllers: [CityGroupController, CityGroupAdminController],
  providers: [CityGroupService],
})
export class CityGroupModule {}
