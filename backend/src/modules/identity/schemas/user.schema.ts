import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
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
  Deleted = 'deleted',
}

@Schema({ timestamps: true, collection: 'users', versionKey: false })
export class User {
  createdAt!: Date;
  updatedAt!: Date;

  @Prop({ required: true, trim: true, lowercase: true, unique: true })
  email!: string;

  @Prop({ trim: true, maxlength: 60, select: false })
  firstName?: string;

  @Prop({ trim: true, maxlength: 60, select: false })
  lastName?: string;

  @Prop({ trim: true, maxlength: 16, select: false })
  phone?: string;

  @Prop({ trim: true, maxlength: 160, select: false })
  addressLine1?: string;

  @Prop({ trim: true, maxlength: 20, select: false })
  postalCode?: string;

  @Prop({ trim: true, maxlength: 80, select: false })
  city?: string;

  @Prop({ trim: true, maxlength: 80, select: false })
  state?: string;

  @Prop({ trim: true, uppercase: true, maxlength: 2, select: false })
  countryCode?: string;

  @Prop({
    trim: true,
    uppercase: true,
    minlength: 20,
    maxlength: 20,
    match: /^[A-F0-9]{20}$/,
    select: false,
  })
  referralCode?: string;

  @Prop({ type: Types.ObjectId, select: false })
  referredBy?: Types.ObjectId;

  @Prop({ select: false })
  termsAcceptedAt?: Date;

  @Prop({ select: false })
  termsVersion?: string;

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

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;

  @Prop({ type: Types.ObjectId, default: null })
  deletedBy!: Types.ObjectId | null;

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
UserSchema.index({ role: 1 });
UserSchema.index({role:1,createdAt:-1,_id:-1});
UserSchema.index({role:1,status:1,createdAt:-1,_id:-1});
UserSchema.index({ referralCode: 1 }, { unique: true, sparse: true });
UserSchema.index({ referredBy: 1, role: 1, status: 1 });
