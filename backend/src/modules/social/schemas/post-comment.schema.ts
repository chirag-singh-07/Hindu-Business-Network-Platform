import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { PostStatus } from './post.schema';

@Schema({ timestamps: true, collection: 'comments', versionKey: false })
export class PostComment {
  _id!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  postId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  authorId!: Types.ObjectId;

  @Prop({ type: Boolean, immutable: true, default: false })
  staffAuthored?: boolean;

  @Prop({ required: true, trim: true, minlength: 1, maxlength: 2000 })
  content!: string;

  @Prop({ required: true, enum: PostStatus, default: PostStatus.Published })
  status!: PostStatus;

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const PostCommentSchema = SchemaFactory.createForClass(PostComment);
PostCommentSchema.index({ postId: 1, status: 1, createdAt: -1, _id: -1 });
PostCommentSchema.index({ authorId: 1, status: 1, createdAt: -1, _id: -1 });
