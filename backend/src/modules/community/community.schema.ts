import { Schema } from 'mongoose';
import type { InferSchemaType } from 'mongoose';
const id = {
  type: Schema.Types.ObjectId,
  required: true,
  immutable: true,
} as const;
const body = { type: String, trim: true, required: true } as const;
const options = { timestamps: true, versionKey: false } as const;
export const messageSchema = new Schema(
  {
    sender: id,
    recipient: id,
    clientId: { ...body, immutable: true },
    text: { ...body, maxlength: 2000 },
    deliveredAt: Date,
    readAt: Date,
    removedAt: Date,
  },
  { ...options, collection: 'messages' },
);
messageSchema.index({ sender: 1, clientId: 1 }, { unique: true });
messageSchema.index({ sender: 1, recipient: 1, _id: -1 });
messageSchema.index({ recipient: 1, readAt: 1, _id: -1 });
messageSchema.index({ sender: 1, _id: -1 });
messageSchema.index({ recipient: 1, _id: -1 });
export type Message = InferSchemaType<typeof messageSchema>;
export const blockSchema = new Schema(
  { owner: id, peer: id },
  { ...options, collection: 'member_blocks' },
);
blockSchema.index({ owner: 1, peer: 1 }, { unique: true });
blockSchema.index({ peer: 1, owner: 1 });
export type Block = InferSchemaType<typeof blockSchema>;
export const followSchema = new Schema(
  { owner: id, peer: id },
  { ...options, collection: 'member_follows' },
);
followSchema.index({ owner: 1, peer: 1 }, { unique: true });
followSchema.index({ owner: 1, _id: -1 });
followSchema.index({ peer: 1, _id: -1 });
export type Follow = InferSchemaType<typeof followSchema>;
export const reviewSchema = new Schema(
  {
    author: id,
    subject: id,
    staffAuthored: { type: Boolean, immutable: true, default: false },
    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { ...body, maxlength: 1000 },
    removedAt: Date,
  },
  { ...options, collection: 'reviews' },
);
reviewSchema.index({ author: 1, subject: 1 }, { unique: true });
reviewSchema.index({ subject: 1, _id: -1 });
export type Review = InferSchemaType<typeof reviewSchema>;
export const reportSchema = new Schema(
  {
    reporter: id,
    target: id,
    kind: { ...body, enum: ['post', 'comment', 'review', 'message'] },
    reason: { ...body, maxlength: 500 },
    decision: { type: String, enum: ['dismiss', 'remove'] },
    reviewer: Schema.Types.ObjectId,
    decisionReason: String,
    closedAt: Date,
  },
  { ...options, collection: 'content_reports' },
);
reportSchema.index({ reporter: 1, target: 1, kind: 1 }, { unique: true });
reportSchema.index({ closedAt: 1, _id: -1 });
export type Report = InferSchemaType<typeof reportSchema>;
export const draftSchema = new Schema(
  {
    owner: id,
    title: { ...body, maxlength: 100 },
    copy: { ...body, maxlength: 500 },
    url: { ...body, maxlength: 2048 },
  },
  { ...options, collection: 'ad_drafts' },
);
draftSchema.index({ owner: 1, _id: -1 });
export type Draft = InferSchemaType<typeof draftSchema>;
export const models = [
  { name: 'MemberFollow', schema: followSchema },
  { name: 'DirectMessage', schema: messageSchema },
  { name: 'MemberBlock', schema: blockSchema },
  { name: 'PeerReview', schema: reviewSchema },
  { name: 'ContentReport', schema: reportSchema },
  { name: 'AdDraft', schema: draftSchema },
];
