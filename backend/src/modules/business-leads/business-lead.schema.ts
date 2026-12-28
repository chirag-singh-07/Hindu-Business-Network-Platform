import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type LeadStatus = 'sent' | 'accepted' | 'contacted' | 'won' | 'lost' | 'declined' | 'withdrawn';

@Schema({ timestamps: true, collection: 'business_leads', versionKey: false })
export class BusinessLead {
  _id!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) senderId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) recipientId!: Types.ObjectId;
  @Prop({ required: true, immutable: true, match: /^[a-f0-9]{32}$/ }) clientId!: string;
  @Prop({ required: true, trim: true, minlength: 8, maxlength: 120 }) title!: string;
  @Prop({ required: true, trim: true, minlength: 20, maxlength: 1500 }) summary!: string;
  @Prop({ required: true, enum: ['sent', 'accepted', 'contacted', 'won', 'lost', 'declined', 'withdrawn'], default: 'sent' }) status!: LeadStatus;
  @Prop({ type: [{ status: String, at: Date, actorId: Types.ObjectId }], default: [] }) history!: { status: LeadStatus; at: Date; actorId: Types.ObjectId }[];
  @Prop({ type: Boolean, default: false }) staffFlagged!: boolean;
  @Prop({ trim: true, maxlength: 500, select: false }) staffReason?: string;
  @Prop({ type: Types.ObjectId, select: false }) staffReviewedBy?: Types.ObjectId;
  @Prop({ type: Date }) staffReviewedAt?: Date;
}

export const BusinessLeadSchema = SchemaFactory.createForClass(BusinessLead);
BusinessLeadSchema.index({ senderId: 1, _id: -1 });
BusinessLeadSchema.index({ senderId: 1, clientId: 1 }, { unique: true });
BusinessLeadSchema.index({ recipientId: 1, _id: -1 });
BusinessLeadSchema.index({ status: 1, _id: -1 });
