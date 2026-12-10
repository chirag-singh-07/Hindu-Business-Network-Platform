import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Types } from "mongoose";
import {
  MembershipBillingInterval,
  MembershipTier,
} from "./membership-plan.schema";

export enum SubscriptionStatus {
  Pending = "pending",
  Active = "active",
  PastDue = "past_due",
  Grace = "grace",
  Cancelled = "cancelled",
  Expired = "expired",
  Refunded = "refunded",
}

@Schema({ _id: false, versionKey: false })
export class SubscriptionPlanSnapshot {
  @Prop({ required: true, trim: true, lowercase: true })
  code!: string;

  @Prop({ required: true, min: 1 })
  version!: number;

  @Prop({ required: true, trim: true })
  displayName!: string;

  @Prop({ required: true, enum: MembershipTier })
  tier!: MembershipTier;

  @Prop({ type: [String], default: [] })
  entitlements!: string[];

  @Prop({ required: true, min: 0 })
  priceAmountMinor!: number;

  @Prop({ required: true, uppercase: true, minlength: 3, maxlength: 3 })
  currencyCode!: string;

  @Prop({ required: true, enum: MembershipBillingInterval })
  billingInterval!: MembershipBillingInterval;
}

export const SubscriptionPlanSnapshotSchema = SchemaFactory.createForClass(
  SubscriptionPlanSnapshot,
);

@Schema({ timestamps: true, collection: "subscriptions", versionKey: false })
export class Subscription {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  userId!: Types.ObjectId;

  @Prop({ type: SubscriptionPlanSnapshotSchema, required: true })
  planSnapshot!: SubscriptionPlanSnapshot;

  @Prop({
    required: true,
    enum: SubscriptionStatus,
    default: SubscriptionStatus.Pending,
  })
  status!: SubscriptionStatus;

  @Prop({ type: Date, required: true })
  currentPeriodStart!: Date;

  @Prop({ type: Date, required: true })
  currentPeriodEnd!: Date;

  @Prop({ type: Date, default: null })
  cancelledAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const SubscriptionSchema = SchemaFactory.createForClass(Subscription);
SubscriptionSchema.index({ userId: 1, createdAt: -1, _id: -1 });
SubscriptionSchema.index({ userId: 1, status: 1, currentPeriodEnd: -1 });
