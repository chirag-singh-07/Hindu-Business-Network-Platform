import { Schema, type InferSchemaType } from 'mongoose';

export const savedPostSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, immutable: true },
    postId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  },
  { collection: 'saved_posts', timestamps: true, versionKey: false },
);
savedPostSchema.index({ userId: 1, postId: 1 }, { unique: true });
savedPostSchema.index({ userId: 1, createdAt: -1, _id: -1 });
savedPostSchema.index({ postId: 1 });
export type SavedPost = InferSchemaType<typeof savedPostSchema>;
