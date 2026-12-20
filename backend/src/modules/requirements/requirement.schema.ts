import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type RequirementKind = 'buy' | 'sell' | 'supplier';
export type RequirementStatus = 'pending' | 'approved' | 'rejected' | 'closed';

@Schema({ timestamps: true, collection: 'business_requirements', versionKey: false })
export class BusinessRequirement {
  _id!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) ownerId!: Types.ObjectId;
  @Prop({ required: true, enum: ['buy', 'sell', 'supplier'] }) kind!: RequirementKind;
  @Prop({ required: true, trim: true, minlength: 8, maxlength: 120 }) title!: string;
  @Prop({ required: true, trim: true, minlength: 20, maxlength: 3000 }) description!: string;
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 80 }) city!: string;
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 80 }) state!: string;
  @Prop({ required: true, enum: ['pending', 'approved', 'rejected', 'closed'], default: 'pending' }) status!: RequirementStatus;
  @Prop({ trim: true, maxlength: 500, select: false }) reviewReason?: string;
  @Prop({ type: Types.ObjectId, select: false }) reviewedBy?: Types.ObjectId;
  @Prop({ type: Date }) reviewedAt?: Date;
}
export const BusinessRequirementSchema = SchemaFactory.createForClass(BusinessRequirement);
BusinessRequirementSchema.index({ status: 1, _id: -1 });
BusinessRequirementSchema.index({ ownerId: 1, _id: -1 });

@Schema({ timestamps: true, collection: 'business_requirement_responses', versionKey: false })
export class RequirementResponse {
  _id!: Types.ObjectId;
  createdAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) requirementId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) senderId!: Types.ObjectId;
  @Prop({ required: true, trim: true, minlength: 10, maxlength: 2000 }) message!: string;
}
export const RequirementResponseSchema = SchemaFactory.createForClass(RequirementResponse);
RequirementResponseSchema.index({ requirementId: 1, senderId: 1 }, { unique: true });
RequirementResponseSchema.index({ requirementId: 1, _id: -1 });
