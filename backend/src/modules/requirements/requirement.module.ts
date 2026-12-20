import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { User, UserSchema } from '../identity/schemas/user.schema';
import { MembershipRoleGuard } from '../membership/membership-role.guard';
import { BusinessRequirement, BusinessRequirementSchema, RequirementResponse, RequirementResponseSchema } from './requirement.schema';
import { RequirementController, RequirementAdminController } from './requirement.controller';
import { RequirementService } from './requirement.service';
@Module({
  imports: [IdentityModule, MongooseModule.forFeature([
    { name: BusinessRequirement.name, schema: BusinessRequirementSchema },
    { name: RequirementResponse.name, schema: RequirementResponseSchema },
    { name: User.name, schema: UserSchema },
  ])],
  controllers: [RequirementController, RequirementAdminController],
  providers: [RequirementService, MembershipRoleGuard],
})
export class RequirementModule {}
