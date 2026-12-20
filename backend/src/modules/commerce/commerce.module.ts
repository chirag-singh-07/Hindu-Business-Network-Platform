import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IdentityModule } from '../identity/identity.module';
import { MembershipRoleGuard } from '../membership/membership-role.guard';
import { SuperAdminGuard } from '../admin/super-admin.guard';
import { Subscription, SubscriptionSchema } from '../membership/schemas/subscription.schema';
import { User, UserSchema } from '../identity/schemas/user.schema';
import { ReferralCredit, ReferralCreditSchema } from './referral-credit.schema';
import { CommerceWebhookEvent, CommerceWebhookEventSchema } from './commerce-webhook.schema';
import { CommerceSettings, CommerceSettingsSchema, CommerceChange, CommerceChangeSchema, PaymentOrder, PaymentOrderSchema } from './commerce.schema';
import { CommerceController, CommerceAdminController } from './commerce.controller';
import { CommerceService } from './commerce.service';
import { PAYMENT_PROVIDER, RazorpayProvider } from './payment-provider';

@Module({
  imports: [IdentityModule, MongooseModule.forFeature([
    { name: CommerceSettings.name, schema: CommerceSettingsSchema },
    { name: CommerceChange.name, schema: CommerceChangeSchema },
    { name: PaymentOrder.name, schema: PaymentOrderSchema },
    { name: Subscription.name, schema: SubscriptionSchema },
    { name: User.name, schema: UserSchema },
    { name: ReferralCredit.name, schema: ReferralCreditSchema },
    { name: CommerceWebhookEvent.name, schema: CommerceWebhookEventSchema },
  ])],
  controllers: [CommerceController, CommerceAdminController],
  providers: [CommerceService, MembershipRoleGuard, SuperAdminGuard,
    { provide: PAYMENT_PROVIDER, useClass: RazorpayProvider }],
})
export class CommerceModule {}
