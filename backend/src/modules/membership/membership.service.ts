import { ForbiddenException, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import type { Model } from "mongoose";
import {
  MembershipPlan,
  MembershipPlanStatus,
  MembershipTier,
} from "./schemas/membership-plan.schema";
import {
  Subscription,
  SubscriptionStatus,
} from "./schemas/subscription.schema";

export const PREMIUM_ENTITLEMENTS = [
  "directory.advanced_filters",
  "contact.view.premium",
  "chat.send",
] as const;

export type PremiumEntitlement = (typeof PREMIUM_ENTITLEMENTS)[number];

type PlanView = {
  code: string;
  version: number;
  displayName: string;
  tier: MembershipTier;
  entitlements: string[];
  priceAmountMinor: number;
  currencyCode: string | null;
  billingInterval: string | null;
};

@Injectable()
export class MembershipService {
  constructor(
    @InjectModel(MembershipPlan.name)
    private readonly plans: Model<MembershipPlan>,
    @InjectModel(Subscription.name)
    private readonly subscriptions: Model<Subscription>,
  ) {}

  async listPlans(): Promise<PlanView[]> {
    const plans = await this.plans
      .find({ status: MembershipPlanStatus.Active })
      .sort({ priceAmountMinor: 1, code: 1, version: -1 })
      .limit(49);
    const freePlan: PlanView = {
      code: "free",
      version: 1,
      displayName: "Free",
      tier: MembershipTier.Free,
      entitlements: [],
      priceAmountMinor: 0,
      currencyCode: null,
      billingInterval: null,
    };
    return [
      freePlan,
      ...plans
        .filter((plan) => plan.code !== "free")
        .map((plan) => ({
          code: plan.code,
          version: plan.version,
          displayName: plan.displayName,
          tier: plan.tier,
          entitlements: plan.entitlements,
          priceAmountMinor: plan.priceAmountMinor,
          currencyCode: plan.currencyCode,
          billingInterval: plan.billingInterval,
        })),
    ];
  }

  async getCurrentMembership(userId: string) {
    const now = new Date();
    const [activeSubscription, latestSubscription] = await Promise.all([
      this.subscriptions
        .findOne({
          userId,
          status: SubscriptionStatus.Active,
          currentPeriodStart: { $lte: now },
          currentPeriodEnd: { $gt: now },
        })
        .sort({ currentPeriodEnd: -1, createdAt: -1 }),
      this.subscriptions.findOne({ userId }).sort({ createdAt: -1, _id: -1 }),
    ]);
    if (!activeSubscription && !latestSubscription) {
      return {
        tier: MembershipTier.Free,
        badge: null,
        subscriptionStatus: "none" as const,
        planCode: "free",
        planVersion: 1,
        entitlements: [] as string[],
        currentPeriodEnd: null,
      };
    }

    const subscription = activeSubscription ?? latestSubscription!;
    const isPremium =
      activeSubscription !== null &&
      activeSubscription !== undefined &&
      activeSubscription.planSnapshot.tier === MembershipTier.Premium;
    const subscriptionStatus =
      subscription.status === SubscriptionStatus.Active &&
      subscription.currentPeriodEnd <= now
        ? SubscriptionStatus.Expired
        : subscription.status;

    return {
      tier: isPremium ? MembershipTier.Premium : MembershipTier.Free,
      badge: isPremium ? 'premium' : null,
      subscriptionStatus,
      planCode: subscription.planSnapshot.code,
      planVersion: subscription.planSnapshot.version,
      entitlements: isPremium ? subscription.planSnapshot.entitlements : [],
      currentPeriodEnd: subscription.currentPeriodEnd,
    };
  }

  async hasEntitlement(
    userId: string,
    entitlement: PremiumEntitlement,
  ): Promise<boolean> {
    const current = await this.getCurrentMembership(userId);
    return (
      current.tier === MembershipTier.Premium &&
      current.entitlements.includes(entitlement)
    );
  }

  async requireEntitlement(
    userId: string,
    entitlement: PremiumEntitlement,
  ): Promise<void> {
    if (!(await this.hasEntitlement(userId, entitlement))) {
      throw new ForbiddenException(
        "This action requires an active premium membership",
      );
    }
  }
}
