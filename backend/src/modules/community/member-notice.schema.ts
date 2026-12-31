import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type MemberNoticeKind = 'event-cancelled' | 'event-reminder' | 'education-approved' | 'education-rejected' | 'membership-renewal-week' | 'membership-renewal-day' | 'membership-expired';

@Schema({ timestamps: true, collection: 'member_notices', versionKey: false })
export class MemberNotice {
  _id!: Types.ObjectId;
  createdAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) ownerId!: Types.ObjectId;
  @Prop({ required: true, enum: ['event-cancelled', 'event-reminder', 'education-approved', 'education-rejected', 'membership-renewal-week', 'membership-renewal-day', 'membership-expired'], immutable: true }) kind!: MemberNoticeKind;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) relatedId!: Types.ObjectId;
  @Prop({ type: Date, default: null, immutable: true }) periodEnd?: Date | null;
  @Prop({ required: true, trim: true, maxlength: 160, immutable: true }) title!: string;
}

export const MemberNoticeSchema = SchemaFactory.createForClass(MemberNotice);
MemberNoticeSchema.index({ ownerId: 1, kind: 1, relatedId: 1 }, { unique: true });
MemberNoticeSchema.index({ ownerId: 1, _id: -1 });
