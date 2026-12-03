import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({
  timestamps: true,
  collection: 'admin_auth_challenges',
  versionKey: false,
})
export class AdminAuthChallenge {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, unique: true, select: false })
  challengeTokenHash!: string;

  @Prop({ required: true, select: false })
  codeHash!: string;

  @Prop({ type: Date, required: true, index: true, select: false })
  expiresAt!: Date;

  @Prop({ default: 0, select: false })
  attempts!: number;

  @Prop({ type: Date, default: null, select: false })
  consumedAt!: Date | null;
}

export const AdminAuthChallengeSchema =
  SchemaFactory.createForClass(AdminAuthChallenge);
