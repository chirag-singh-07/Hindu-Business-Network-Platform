import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum PostVisibility {
  Public = 'public',
  Members = 'members',
}

export enum PostStatus {
  Published = 'published',
  Deleted = 'deleted',
}

@Schema({ timestamps: true, collection: 'posts', versionKey: false })
export class Post {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  authorId!: Types.ObjectId;

  @Prop({ type: Boolean, immutable: true, default: false })
  staffAuthored?: boolean;

  @Prop({ required: true, trim: true, minlength: 1, maxlength: 3000 })
  content!: string;

  @Prop({
    required: true,
    enum: PostVisibility,
    default: PostVisibility.Public,
  })
  visibility!: PostVisibility;

  @Prop({ required: true, enum: PostStatus, default: PostStatus.Published })
  status!: PostStatus;

  @Prop({
    type: { width: Number, height: Number, _id: false },
    immutable: true,
  })
  image?: { width: number; height: number };

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const PostSchema = SchemaFactory.createForClass(Post);
PostSchema.index({ status: 1, visibility: 1, createdAt: -1, _id: -1 });
PostSchema.index({ status: 1, createdAt: -1, _id: -1 });
PostSchema.index({ authorId: 1, status: 1, createdAt: -1, _id: -1 });
