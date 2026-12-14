import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'post_reactions',
  versionKey: false,
})
export class PostReaction {
  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  postId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  userId!: Types.ObjectId;

  createdAt!: Date;
}

export const PostReactionSchema = SchemaFactory.createForClass(PostReaction);
PostReactionSchema.index({ postId: 1, userId: 1 }, { unique: true });
PostReactionSchema.index({ postId: 1, createdAt: -1, _id: -1 });
