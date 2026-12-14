import { removePhoto } from '../social/post-image';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import type { Connection, Model } from 'mongoose';
import {
  AdminAuditAction,
  AdminAuditLog,
} from '../admin/schemas/admin-audit-log.schema';
import { Post, PostStatus } from '../social/schemas/post.schema';
import { PostComment } from '../social/schemas/post-comment.schema';
import { oid, older, page } from './community.service';
import type { DecisionDto, PageDto, ReportDto } from './community.dto';
import type { Message, Report, Review } from './community.schema';

@Injectable()
export class ModerationService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    @InjectModel('ContentReport') private readonly reports: Model<Report>,
    @InjectModel('PeerReview') private readonly reviews: Model<Review>,
    @InjectModel('DirectMessage') private readonly messages: Model<Message>,
    @InjectModel(Post.name) private readonly posts: Model<Post>,
    @InjectModel(PostComment.name)
    private readonly comments: Model<PostComment>,
    @InjectModel(AdminAuditLog.name)
    private readonly logs: Model<AdminAuditLog>,
  ) {}
  async file(user: string, input: ReportDto) {
    const reporter = oid(user),
      target = oid(input.targetId),
      kind = input.kind;
    const published = { _id: target, status: PostStatus.Published };
    const visible =
      kind === 'message'
        ? await this.messages.exists({
            _id: target,
            recipient: reporter,
            removedAt: null,
          })
        : kind === 'review'
          ? await this.reviews.exists({
              _id: target,
              subject: reporter,
              removedAt: null,
            })
          : kind === 'post'
            ? await this.posts.exists(published)
            : await this.comments.exists(published);
    if (!visible) throw new NotFoundException();
    const row = await this.reports.findOneAndUpdate(
      { reporter, target, kind },
      { $setOnInsert: { reporter, target, kind, reason: input.reason } },
      { upsert: true, returnDocument: 'after' },
    );
    return { id: String(row!._id), closed: !!row!.closedAt };
  }
  async queue(q: PageDto) {
    return page(
      await this.reports
        .find({ ...older(q), closedAt: null })
        .sort({ _id: -1 })
        .limit(q.limit + 1),
      q.limit,
      (r) => ({
        id: String(r._id),
        kind: r.kind,
        reason: r.reason,
        createdAt: r.createdAt,
      }),
    );
  }
  async evidence(user: string, id: string) {
    const r = await this.reports.findOne({ _id: oid(id), closedAt: null });
    if (!r) throw new NotFoundException();
    const key = { _id: r.target };
    const text =
      r.kind === 'message'
        ? (
            await this.messages.findOne({
              ...key,
              recipient: r.reporter,
              removedAt: null,
            })
          )?.text
        : r.kind === 'review'
          ? (
              await this.reviews.findOne({
                ...key,
                subject: r.reporter,
                removedAt: null,
              })
            )?.text
          : r.kind === 'post'
            ? (
                await this.posts.findOne({
                  ...key,
                  status: PostStatus.Published,
                })
              )?.content
            : (
                await this.comments.findOne({
                  ...key,
                  status: PostStatus.Published,
                })
              )?.content;
    await this.logs.create({
      actorId: oid(user),
      targetId: r._id,
      action: AdminAuditAction.CaseViewed,
    });
    return { id, kind: r.kind, text: text ?? null };
  }
  async decide(user: string, id: string, d: DecisionDto) {
    const actorId = oid(user),
      targetId = oid(id),
      now = new Date();
    let removedPost: ReturnType<typeof oid> | undefined;
    await this.db.transaction(async (session) => {
      const r = await this.reports.findOneAndUpdate(
        { _id: targetId, closedAt: null },
        {
          $set: {
            reviewer: actorId,
            closedAt: now,
            decision: d.action,
            decisionReason: d.reason,
          },
        },
        { session },
      );
      if (!r)
        throw new ConflictException('Report unavailable or already resolved');
      if (d.action === 'remove') {
        const key = { _id: r.target },
          redact = { $set: { removedAt: now }, $unset: { text: 1 } },
          remove = {
            $set: { status: PostStatus.Deleted, deletedAt: now },
            $unset: { content: 1 },
          };
        if (r.kind === 'message')
          await this.messages.updateOne(
            { ...key, recipient: r.reporter },
            redact,
            { session },
          );
        else if (r.kind === 'review')
          await this.reviews.updateOne(
            { ...key, subject: r.reporter },
            redact,
            { session },
          );
        else if (r.kind === 'post') {
          await this.posts.updateOne(key, remove, { session });
          removedPost = r.target;
        } else await this.comments.updateOne(key, remove, { session });
      }
      await this.logs.create(
        [
          {
            actorId,
            targetId,
            action:
              d.action === 'remove'
                ? AdminAuditAction.ContentRemoved
                : AdminAuditAction.CaseDismissed,
          },
        ],
        { session },
      );
    });
    if (removedPost) await removePhoto(removedPost);
    return { id, decision: d.action };
  }
  async audit(q: PageDto) {
    return page(
      await this.logs
        .find(older(q))
        .sort({ _id: -1 })
        .limit(q.limit + 1),
      q.limit,
      (r) => ({
        id: String(r._id),
        action: r.action,
        actorId: String(r.actorId),
        targetId: String(r.targetId),
        createdAt: r.createdAt,
      }),
    );
  }
}
