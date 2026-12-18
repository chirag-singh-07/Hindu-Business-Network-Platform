import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema } from 'mongoose';
import type { Types } from 'mongoose';

export enum BusinessProfileVisibility {
  Private = 'private',
  Members = 'members',
  Public = 'public',
}

export enum BusinessContactVisibility {
  Private = 'private',
  Members = 'members',
  Public = 'public',
}

export enum BusinessType {
  SoleProprietorship = 'sole_proprietorship',
  Partnership = 'partnership',
  LimitedLiabilityPartnership = 'limited_liability_partnership',
  PrivateLimited = 'private_limited',
  PublicLimited = 'public_limited',
  Other = 'other',
  ProductBased = 'product_based',
  ServiceBased = 'service_based',
}

export enum BusinessVerificationStatus {
  NotSubmitted = 'not_submitted',
  Pending = 'pending',
  Verified = 'verified',
  Rejected = 'rejected',
}

@Schema({
  timestamps: true,
  collection: 'business_profiles',
  versionKey: false,
})
export class BusinessProfile {
  createdAt!: Date;
  updatedAt!: Date;

  @Prop({
    type: MongoSchema.Types.ObjectId,
    required: true,
    unique: true,
    immutable: true,
  })
  userId!: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 160 })
  businessName!: string;

  @Prop({ required: true, enum: BusinessType })
  businessType!: BusinessType;

  @Prop({ required: true, trim: true, maxlength: 80 })
  industry!: string;

  @Prop({ trim: true, maxlength: 80, default: '' })
  category!: string;

  @Prop({ trim: true, maxlength: 1500, default: '' })
  description!: string;

  @Prop({ trim: true, maxlength: 2048, default: '' })
  website!: string;

  @Prop({
    type: [{ type: String, trim: true, maxlength: 80 }],
    default: [],
    validate: {
      validator: (values: string[]) => values.length <= 25,
      message: 'A business profile can list at most 25 products or services',
    },
  })
  productsAndServices!: string[];

  @Prop({ trim: true, maxlength: 80, default: '' })
  city!: string;

  @Prop({ trim: true, maxlength: 160, select: false, default: '' })
  addressLine1!: string;

  @Prop({ trim: true, maxlength: 20, select: false, default: '' })
  postalCode!: string;

  @Prop({ trim: true, match: /^[a-f0-9-]{36}\.(png|jpg|webp)$/i, default: '' })
  logoFileName!: string;

  @Prop({ trim: true, maxlength: 80, default: '' })
  state!: string;

  @Prop({
    trim: true,
    uppercase: true,
    match: /^(?:[A-Z]{2})?$/,
    default: '',
  })
  countryCode!: string;

  @Prop({
    trim: true,
    lowercase: true,
    maxlength: 254,
    select: false,
    default: '',
  })
  contactEmail!: string;

  @Prop({ trim: true, maxlength: 16, select: false, default: '' })
  contactPhone!: string;

  @Prop({
    trim: true,
    uppercase: true,
    maxlength: 15,
    select: false,
    default: '',
  })
  gstin!: string;

  @Prop({
    required: true,
    enum: BusinessProfileVisibility,
    default: BusinessProfileVisibility.Members,
  })
  visibility!: BusinessProfileVisibility;

  @Prop({
    required: true,
    enum: BusinessContactVisibility,
    default: BusinessContactVisibility.Private,
  })
  contactVisibility!: BusinessContactVisibility;

  // This field is intentionally absent from member write DTOs. Verification is staff controlled.
  @Prop({
    required: true,
    enum: BusinessVerificationStatus,
    default: BusinessVerificationStatus.NotSubmitted,
  })
  verificationStatus!: BusinessVerificationStatus;

  @Prop({ type: MongoSchema.Types.ObjectId })
  reviewId?: Types.ObjectId;

  @Prop({ type: Date })
  reviewSubmittedAt?: Date;

  @Prop({ type: String, maxlength: 500, select: false })
  reviewReason?: string;
}

export const BusinessProfileSchema =
  SchemaFactory.createForClass(BusinessProfile);
BusinessProfileSchema.index({ reviewId: 1 }, { unique: true, sparse: true });
BusinessProfileSchema.index({ verificationStatus: 1, _id: -1 });
BusinessProfileSchema.index({ visibility: 1, _id: -1 });
