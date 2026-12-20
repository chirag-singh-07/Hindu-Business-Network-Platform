import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'referral_credits', versionKey: false })
export class ReferralCredit {
  _id!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) referrerId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, unique: true }) referredUserId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) sourceOrderId!: Types.ObjectId;
  @Prop({ required: true, default: 10000 }) amountMinor!: number;
  @Prop({ required: true, enum: ['pending', 'reserved', 'redeemed', 'revoked'] }) status!: 'pending' | 'reserved' | 'redeemed' | 'revoked';
  @Prop({ required: true }) eligibleAt!: Date;
  @Prop({ type: Types.ObjectId, default: null }) appliedOrderId!: Types.ObjectId | null;
  createdAt!: Date;
}
export const ReferralCreditSchema = SchemaFactory.createForClass(ReferralCredit);
ReferralCreditSchema.index({ referrerId: 1, status: 1, eligibleAt: 1 });
ReferralCreditSchema.index({ appliedOrderId: 1 }, { sparse: true });
