import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema, Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'commerce_settings', versionKey: false })
export class CommerceSettings {
  @Prop({ required: true, unique: true }) key!: string;
  @Prop({ required: true }) revision!: number;
  @Prop({ required: true }) monthlyAmountMinor!: number;
  @Prop({ required: true }) annualDiscountPercent!: number;
  @Prop({ required: true }) taxPercent!: number;
  @Prop({ required: true }) refundDays!: number;
  @Prop({ default: '' }) whatsappNumber!: string;
  @Prop({ default: false }) checkoutEnabled!: boolean;
  @Prop({ default: '' }) supplierLegalName!: string;
  @Prop({ default: '' }) supplierAddress!: string;
  @Prop({ default: '' }) supplierGstin!: string;
  @Prop({ default: '' }) supplierSac!: string;
}
export const CommerceSettingsSchema = SchemaFactory.createForClass(CommerceSettings);

@Schema({ timestamps: true, collection: 'commerce_changes', versionKey: false })
export class CommerceChange {
  @Prop({ type: Types.ObjectId, required: true }) actorId!: Types.ObjectId;
  @Prop({ required: true }) revision!: number;
  @Prop({ type: MongoSchema.Types.Mixed, required: true }) settings!: Record<string, unknown>;
}
export const CommerceChangeSchema = SchemaFactory.createForClass(CommerceChange);
CommerceChangeSchema.index({ revision: 1 }, { unique: true });

@Schema({ timestamps: true, collection: 'payment_orders', versionKey: false })
export class PaymentOrder {
  _id!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) userId!: Types.ObjectId;
  @Prop({ required: true }) requestKey!: string;
  @Prop({ required: true }) interval!: 'monthly' | 'annual';
  @Prop({ required: true }) provider!: string;
  @Prop({ type: String, default: null }) providerOrderId!: string | null;
  @Prop({ type: String, default: null }) paymentId!: string | null;
  @Prop({ required: true }) status!: 'creating' | 'pending' | 'paid' | 'refund_requested' | 'refunding' | 'refunded' | 'failed';
  @Prop({ required: true }) settingsRevision!: number;
  @Prop({ required: true }) subtotalMinor!: number;
  @Prop({ default: 0 }) creditAppliedMinor!: number;
  @Prop({ type: Types.ObjectId, default: null }) referralCreditId!: Types.ObjectId | null;
  @Prop({ required: true }) taxMinor!: number;
  @Prop({ required: true }) totalMinor!: number;
  @Prop({ required: true }) taxPercent!: number;
  @Prop({ required: true }) refundDays!: number;
  @Prop({ type: MongoSchema.Types.Mixed, default: null }) supplierSnapshot!: { legalName: string; address: string; gstin: string; sac: string } | null;
  @Prop({ type: Date, default: null }) paidAt!: Date | null;
  @Prop({ type: Date, default: null }) refundRequestedAt!: Date | null;
  @Prop({ type: String, default: null }) refundId!: string | null;
  @Prop({ type: String, default: null, maxlength: 500 }) refundReason!: string | null;
  @Prop({ type: Types.ObjectId, default: null }) refundActorId!: Types.ObjectId | null;
  createdAt!: Date;
}
export const PaymentOrderSchema = SchemaFactory.createForClass(PaymentOrder);
PaymentOrderSchema.index({ userId: 1, requestKey: 1 }, { unique: true });
PaymentOrderSchema.index({ providerOrderId: 1 }, { unique: true, partialFilterExpression: { providerOrderId: { $type: 'string' } } });
PaymentOrderSchema.index({ paymentId: 1 }, { unique: true, partialFilterExpression: { paymentId: { $type: 'string' } } });
PaymentOrderSchema.index({ userId: 1, _id: -1 });
PaymentOrderSchema.index({ status: 1, createdAt: 1 });
