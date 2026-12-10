import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { Types } from "mongoose";

export enum MembershipTier {
  Free = "free",
  Premium = "premium",
}

export enum MembershipPlanStatus {
  Draft = "draft",
  Active = "active",
  Retired = "retired",
}

export enum MembershipBillingInterval {
  Monthly = "monthly",
  Quarterly = "quarterly",
  Annual = "annual",
}

@Schema({ timestamps: true, collection: "membership_plans", versionKey: false })
export class MembershipPlan {
  _id!: Types.ObjectId;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 40 })
  code!: string;

  @Prop({ required: true, min: 1, max: 1000 })
  version!: number;

  @Prop({ required: true, trim: true, maxlength: 80 })
  displayName!: string;

  @Prop({ required: true, enum: MembershipTier })
  tier!: MembershipTier;

  @Prop({ type: [String], default: [] })
  entitlements!: string[];

  @Prop({ required: true, min: 0 })
  priceAmountMinor!: number;

  @Prop({
    type: String,
    uppercase: true,
    minlength: 3,
    maxlength: 3,
    default: null,
  })
  currencyCode!: string | null;

  @Prop({ type: String, enum: MembershipBillingInterval, default: null })
  billingInterval!: MembershipBillingInterval | null;

  @Prop({
    required: true,
    enum: MembershipPlanStatus,
    default: MembershipPlanStatus.Draft,
  })
  status!: MembershipPlanStatus;

  createdAt!: Date;
  updatedAt!: Date;
}

export const MembershipPlanSchema =
  SchemaFactory.createForClass(MembershipPlan);
MembershipPlanSchema.index({ code: 1, version: 1 }, { unique: true });
MembershipPlanSchema.index(
  { code: 1 },
  {
    unique: true,
    partialFilterExpression: { status: MembershipPlanStatus.Active },
  },
);
MembershipPlanSchema.index({ status: 1, tier: 1, priceAmountMinor: 1 });
