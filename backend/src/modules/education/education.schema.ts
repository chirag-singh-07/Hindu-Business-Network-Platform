import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type EducationStatus = 'pending' | 'approved' | 'rejected';

@Schema({ timestamps: true, collection: 'education_submissions', versionKey: false })
export class EducationSubmission {
  _id!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) ownerId!: Types.ObjectId;
  @Prop({ required: true, match: /^[a-f0-9]{32}$/, immutable: true }) clientId!: string;
  @Prop({ required: true, trim: true, minlength: 8, maxlength: 160 }) title!: string;
  @Prop({ type: Date, required: true }) courseDate!: Date;
  @Prop({ type: Number, required: true, min: 1, max: 10 }) hours!: number;
  @Prop({ trim: true, maxlength: 2048 }) proofUrl?: string;
  @Prop({ required: true, enum: ['pending', 'approved', 'rejected'], default: 'pending' }) status!: EducationStatus;
  @Prop({ type: Date }) reviewedAt?: Date;
  @Prop({ type: Types.ObjectId, select: false }) reviewedBy?: Types.ObjectId;
  @Prop({ trim: true, maxlength: 500 }) reviewReason?: string;
  @Prop({ type: [{ status: String, at: Date, actorId: Types.ObjectId, reason: String }], default: [] })
  history!: Array<{ status: EducationStatus; at: Date; actorId: Types.ObjectId; reason?: string }>;
}

export const EducationSubmissionSchema = SchemaFactory.createForClass(EducationSubmission);
EducationSubmissionSchema.index({ ownerId: 1, clientId: 1 }, { unique: true });
EducationSubmissionSchema.index({ ownerId: 1, status: 1, _id: -1 });
EducationSubmissionSchema.index({ status: 1, _id: -1 });
