import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongoSchema } from 'mongoose';
import type { Types } from 'mongoose';

export enum MemberProfileVisibility {
  Members = 'members',
  Private = 'private',
}

export enum ProfileFieldVisibility {
  Members = 'members',
  Private = 'private',
}

@Schema({ timestamps: true, collection: 'member_profiles', versionKey: false })
export class MemberProfile {
  createdAt!: Date;
  updatedAt!: Date;

  @Prop({
    type: MongoSchema.Types.ObjectId,
    required: true,
    unique: true,
    immutable: true,
  })
  userId!: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 100, select: false })
  fullName!: string;

  @Prop({ trim: true, maxlength: 16, select: false, default: '' })
  phone!: string;

  @Prop({ trim: true, maxlength: 160, select: false, default: '' })
  addressLine1!: string;

  @Prop({ trim: true, maxlength: 20, select: false, default: '' })
  postalCode!: string;

  @Prop({ required: true, trim: true, maxlength: 60 })
  displayName!: string;

  @Prop({ trim: true, maxlength: 120, default: '' })
  headline!: string;

  @Prop({ trim: true, maxlength: 1000, default: '' })
  bio!: string;

  @Prop({ trim: true, maxlength: 80, default: '' })
  city!: string;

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
    required: true,
    enum: MemberProfileVisibility,
    default: MemberProfileVisibility.Members,
  })
  visibility!: MemberProfileVisibility;

  @Prop({
    required: true,
    enum: ProfileFieldVisibility,
    default: ProfileFieldVisibility.Private,
  })
  locationVisibility!: ProfileFieldVisibility;
}

export const MemberProfileSchema = SchemaFactory.createForClass(MemberProfile);
