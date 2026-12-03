import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum UserRole {
  Member = 'member',
  Admin = 'admin',
  SuperAdmin = 'super_admin',
}

export enum UserStatus {
  PendingVerification = 'pending_verification',
  Active = 'active',
  Suspended = 'suspended',
}

@Schema({ timestamps: true, collection: 'users', versionKey: false })
export class User {
  @Prop({ required: true, trim: true, lowercase: true, unique: true })
  email!: string;

  @Prop({ required: true, select: false })
  passwordHash!: string;

  @Prop({ required: true, enum: UserRole, default: UserRole.Member })
  role!: UserRole;

  @Prop({
    required: true,
    enum: UserStatus,
    default: UserStatus.PendingVerification,
  })
  status!: UserStatus;

  @Prop({ select: false })
  emailVerificationCodeHash?: string;

  @Prop({ select: false })
  emailVerificationExpiresAt?: Date;

  @Prop({ default: 0, select: false })
  emailVerificationAttempts!: number;

  @Prop({ select: false })
  passwordResetCodeHash?: string;

  @Prop({ select: false })
  passwordResetExpiresAt?: Date;

  @Prop({ default: 0, select: false })
  passwordResetAttempts!: number;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index(
  { role: 1 },
  {
    unique: true,
    partialFilterExpression: { role: UserRole.SuperAdmin },
  },
);
