import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum AdminAuditAction {
  MemberAdded = 'member.added',
  PostAdded = 'post.added',
  PostDeleted = 'post.deleted',
  CommentAdded = 'comment.added',
  CommentDeleted = 'comment.deleted',
  ReviewAdded = 'review.added',
  ReviewDeleted = 'review.deleted',
  ReviewViewed = 'review.viewed',
  DraftAdded = 'draft.added',
  DraftDeleted = 'draft.deleted',
  MemberDeleted = 'member.deleted',
  CaseViewed = 'report.viewed',
  CaseDismissed = 'report.dismissed',
  ContentRemoved = 'report.removed',
}

@Schema({ timestamps: true, collection: 'admin_audit_logs', versionKey: false })
export class AdminAuditLog {
  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  actorId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, immutable: true })
  targetId!: Types.ObjectId;

  @Prop({ required: true, enum: AdminAuditAction, immutable: true })
  action!: AdminAuditAction;

  createdAt!: Date;
}

export const AdminAuditLogSchema = SchemaFactory.createForClass(AdminAuditLog);
AdminAuditLogSchema.index({ targetId: 1, createdAt: -1 });
AdminAuditLogSchema.index({ actorId: 1, createdAt: -1 });
