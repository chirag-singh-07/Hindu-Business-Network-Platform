import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type ActivityStatus = 'pending' | 'confirmed' | 'declined' | 'withdrawn' | 'reversed';
type Event = { status: ActivityStatus; at: Date; actorId: Types.ObjectId; reason?: string };

@Schema({ timestamps: true, collection: 'one_to_one_meetings', versionKey: false })
export class OneToOneMeeting {
  _id!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) initiatorId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) peerId!: Types.ObjectId;
  @Prop({ required: true, immutable: true, match: /^[a-f0-9]{32}$/ }) clientId!: string;
  @Prop({ required: true, trim: true, minlength: 8, maxlength: 160 }) topic!: string;
  @Prop({ type: Date, required: true }) happenedAt!: Date;
  @Prop({ required: true, enum: ['pending', 'confirmed', 'declined', 'withdrawn'], default: 'pending' }) status!: ActivityStatus;
  @Prop({ type: [{ status: String, at: Date, actorId: Types.ObjectId, reason: String }], default: [] }) history!: Event[];
}
export const OneToOneMeetingSchema = SchemaFactory.createForClass(OneToOneMeeting);
OneToOneMeetingSchema.index({ initiatorId: 1, clientId: 1 }, { unique: true });
OneToOneMeetingSchema.index({ initiatorId: 1, _id: -1 });
OneToOneMeetingSchema.index({ peerId: 1, _id: -1 });

@Schema({ timestamps: true, collection: 'closed_business_records', versionKey: false })
export class ClosedBusinessRecord {
  _id!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) leadId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) sellerId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) referrerId!: Types.ObjectId;
  @Prop({ required: true, immutable: true, match: /^[a-f0-9]{32}$/ }) clientId!: string;
  @Prop({ type: Number, required: true, min: 100, max: 1_000_000_000_000 }) amountMinor!: number;
  @Prop({ type: Date, required: true }) occurredAt!: Date;
  @Prop({ required: true, enum: ['pending', 'confirmed', 'declined', 'withdrawn', 'reversed'], default: 'pending' }) status!: ActivityStatus;
  @Prop({ type: Boolean, required: true, default: true }) active!: boolean;
  @Prop({ type: [{ status: String, at: Date, actorId: Types.ObjectId, reason: String }], default: [] }) history!: Event[];
  @Prop({ type: Boolean, default: false }) staffFlagged!: boolean;
  @Prop({ type: String, trim: true, maxlength: 500, select: false }) staffReason?: string;
  @Prop({ type: Types.ObjectId, select: false }) staffReviewedBy?: Types.ObjectId;
  @Prop({ type: Date }) staffReviewedAt?: Date;
}
export const ClosedBusinessRecordSchema = SchemaFactory.createForClass(ClosedBusinessRecord);
ClosedBusinessRecordSchema.index({ sellerId: 1, clientId: 1 }, { unique: true });
ClosedBusinessRecordSchema.index({ leadId: 1, active: 1 }, { unique: true, partialFilterExpression: { active: true } });
ClosedBusinessRecordSchema.index({ sellerId: 1, _id: -1 });
ClosedBusinessRecordSchema.index({ referrerId: 1, _id: -1 });
