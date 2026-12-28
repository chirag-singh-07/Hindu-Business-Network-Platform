import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'city_groups', versionKey: false })
export class CityGroup {
  _id!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
  @Prop({ required: true, trim: true, lowercase: true, unique: true, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ }) slug!: string;
  @Prop({ required: true, trim: true, minlength: 3, maxlength: 100 }) title!: string;
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 80 }) city!: string;
  @Prop({ required: true, trim: true, minlength: 2, maxlength: 80 }) state!: string;
  @Prop({ required: true, trim: true, minlength: 20, maxlength: 1000 }) description!: string;
  @Prop({ required: true, enum: ['active', 'paused'], default: 'active' }) status!: 'active' | 'paused';
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) createdBy!: Types.ObjectId;
}
export const CityGroupSchema = SchemaFactory.createForClass(CityGroup);
CityGroupSchema.index({ status: 1, state: 1, city: 1, _id: -1 });

@Schema({ timestamps: true, collection: 'city_group_memberships', versionKey: false })
export class CityGroupMembership {
  _id!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) groupId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) memberId!: Types.ObjectId;
  @Prop({ required: true, enum: ['joined', 'left'], default: 'joined' }) status!: 'joined' | 'left';
}
export const CityGroupMembershipSchema = SchemaFactory.createForClass(CityGroupMembership);
CityGroupMembershipSchema.index({ groupId: 1, memberId: 1 }, { unique: true });
CityGroupMembershipSchema.index({ memberId: 1, status: 1, _id: -1 });

@Schema({ timestamps: true, collection: 'city_group_events', versionKey: false })
export class CityGroupEvent {
  _id!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) groupId!: Types.ObjectId;
  @Prop({ required: true, trim: true, minlength: 8, maxlength: 120 }) title!: string;
  @Prop({ required: true, trim: true, minlength: 20, maxlength: 2000 }) description!: string;
  @Prop({ required: true, trim: true, minlength: 3, maxlength: 160 }) venue!: string;
  @Prop({ type: Date, required: true }) startsAt!: Date;
  @Prop({ type: Date, required: true }) endsAt!: Date;
  @Prop({ type: Number, required: true, min: 1, max: 1000 }) capacity!: number;
  @Prop({ type: Number, required: true, default: 0, min: 0 }) rsvpCount!: number;
  @Prop({ required: true, enum: ['draft', 'published', 'cancelled'], default: 'draft' }) status!: 'draft' | 'published' | 'cancelled';
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) createdBy!: Types.ObjectId;
}
export const CityGroupEventSchema = SchemaFactory.createForClass(CityGroupEvent);
CityGroupEventSchema.index({ groupId: 1, status: 1, startsAt: 1 });
CityGroupEventSchema.index({ status: 1, startsAt: 1 });

@Schema({ timestamps: true, collection: 'city_group_event_rsvps', versionKey: false })
export class CityGroupEventRsvp {
  _id!: Types.ObjectId;
  createdAt!: Date;
  updatedAt!: Date;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) eventId!: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true, immutable: true }) memberId!: Types.ObjectId;
  @Prop({ required: true, enum: ['going', 'cancelled', 'attended'] }) status!: 'going' | 'cancelled' | 'attended';
  @Prop({ type: Date }) checkedInAt?: Date;
  @Prop({ type: Types.ObjectId, select: false }) checkedInBy?: Types.ObjectId;
}
export const CityGroupEventRsvpSchema = SchemaFactory.createForClass(CityGroupEventRsvp);
CityGroupEventRsvpSchema.index({ eventId: 1, memberId: 1 }, { unique: true });
CityGroupEventRsvpSchema.index({ eventId: 1, status: 1, _id: -1 });
CityGroupEventRsvpSchema.index({ memberId: 1, status: 1, _id: -1 });
