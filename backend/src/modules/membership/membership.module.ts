import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { IdentityModule } from "../identity/identity.module";
import { MembershipController } from "./membership.controller";
import { MembershipRoleGuard } from "./membership-role.guard";
import { MembershipService } from "./membership.service";
import {
  MembershipPlan,
  MembershipPlanSchema,
} from "./schemas/membership-plan.schema";
import {
  Subscription,
  SubscriptionSchema,
} from "./schemas/subscription.schema";

@Module({
  imports: [
    IdentityModule,
    MongooseModule.forFeature([
      { name: MembershipPlan.name, schema: MembershipPlanSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
    ]),
  ],
  controllers: [MembershipController],
  providers: [MembershipService, MembershipRoleGuard],
  exports: [MembershipService],
})
export class MembershipModule {}
