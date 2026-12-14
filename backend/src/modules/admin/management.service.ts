import { removePhoto } from '../social/post-image';
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { ClientSession, Connection, Model, Types } from 'mongoose';
import type { DraftDto, PageDto, ReviewDto } from '../community/community.dto';
import type { Draft, Review } from '../community/community.schema';
import { oid, older, page } from '../community/community.service';
import { AuthService } from '../identity/auth.service';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import {
  Post,
  PostStatus,
  PostVisibility,
} from '../social/schemas/post.schema';
import { PostComment } from '../social/schemas/post-comment.schema';
import { PostReaction } from '../social/schemas/post-reaction.schema';
import type {
  AddCommentDto,
  AddMemberDto,
  AddPostDto,
} from './dto/management.dto';
import {
  AdminAuditAction as Action,
  AdminAuditLog,
} from './schemas/admin-audit-log.schema';

const published = { status: PostStatus.Published };
const publicPost = { ...published, visibility: PostVisibility.Public };
function redact() {
  return {
    $set: { status: PostStatus.Deleted, deletedAt: new Date() },
    $unset: { content: 1 },
  };
}

@Injectable()
export class ManagementService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    @Inject(AuthService) private readonly auth: AuthService,
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Post.name) private readonly posts: Model<Post>,
    @InjectModel(PostComment.name)
    private readonly comments: Model<PostComment>,
    @InjectModel(PostReaction.name) private readonly likes: Model<PostReaction>,
    @InjectModel('PeerReview') private readonly reviews: Model<Review>,
    @InjectModel('AdDraft') private readonly drafts: Model<Draft>,
    @InjectModel(AdminAuditLog.name)
    private readonly logs: Model<AdminAuditLog>,
  ) {}

  private async write(
    actor: string,
    action: Action,
    change: (session: ClientSession) => Promise<Types.ObjectId>,
  ) {
    try {
      return await this.db.transaction(async (session) => {
        const targetId = await change(session);
        await this.logs.create([{ actorId: oid(actor), targetId, action }], {
          session,
        });
        return { id: String(targetId) };
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new ConflictException(
          action === Action.MemberAdded
            ? 'This email is already registered.'
            : 'You already reviewed this member.',
        );
      throw error;
    }
  }

  async member(actor: string, dto: AddMemberDto) {
    const passwordHash = await this.auth.pendingPasswordHash();
    return this.write(actor, Action.MemberAdded, async (session) => {
      const user = await new this.users({
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: UserRole.Member,
        status: UserStatus.PendingVerification,
        passwordHash,
      }).save({ session });
      return user._id;
    });
  }
  post(actor: string, dto: AddPostDto) {
    return this.write(actor, Action.PostAdded, async (session) => {
      const row = await new this.posts({
        ...publicPost,
        authorId: oid(actor),
        staffAuthored: true,
        content: dto.content.trim(),
      }).save({ session });
      return row._id;
    });
  }
  async removePost(actor: string, id: string) {
    const postId = oid(id);
    const result = await this.write(
      actor,
      Action.PostDeleted,
      async (session) => {
        const result = await this.posts.updateOne(
          { _id: postId, ...publicPost },
          redact(),
          { session },
        );
        if (!result.matchedCount)
          throw new NotFoundException('Public post unavailable');
        await this.comments.updateMany({ postId, ...published }, redact(), {
          session,
        });
        await this.likes.deleteMany({ postId }, { session });
        return postId;
      },
    );
    await removePhoto(postId);
    return result;
  }
  comment(actor: string, id: string, dto: AddCommentDto) {
    const postId = oid(id);
    return this.write(actor, Action.CommentAdded, async (session) => {
      if (
        !(await this.posts
          .exists({ _id: postId, ...publicPost })
          .session(session))
      )
        throw new NotFoundException('Public post unavailable');
      const row = await new this.comments({
        postId,
        authorId: oid(actor),
        staffAuthored: true,
        content: dto.content.trim(),
      }).save({ session });
      return row._id;
    });
  }
  removeComment(actor: string, id: string, reply: string) {
    const postId = oid(id),
      _id = oid(reply);
    return this.write(actor, Action.CommentDeleted, async (session) => {
      if (
        !(await this.posts
          .exists({ _id: postId, ...publicPost })
          .session(session))
      )
        throw new NotFoundException('Public post unavailable');
      const result = await this.comments.updateOne(
        { _id, postId, ...published },
        redact(),
        { session },
      );
      if (!result.matchedCount)
        throw new NotFoundException('Comment unavailable');
      return _id;
    });
  }
  async listReviews(q: PageDto) {
    const rows = await this.reviews
      .find({ removedAt: null, ...older(q) })
      .select('subject rating staffAuthored createdAt')
      .sort({ _id: -1 })
      .limit(q.limit + 1);
    return page(rows, q.limit, (r) => ({
      id: String(r._id),
      subjectId: String(r.subject),
      rating: r.rating,
      staffAuthored: !!r.staffAuthored,
      createdAt: r.createdAt,
    }));
  }
  async readReview(actor: string, id: string) {
    const row = await this.reviews
      .findOne({ _id: oid(id), removedAt: null })
      .select('text');
    if (!row) throw new NotFoundException('Review unavailable');
    await this.logs.create({
      actorId: oid(actor),
      targetId: row._id,
      action: Action.ReviewViewed,
    });
    return { text: row.text };
  }
  addReview(actor: string, id: string, dto: ReviewDto) {
    const subject = oid(id);
    return this.write(actor, Action.ReviewAdded, async (session) => {
      if (
        !(await this.users
          .exists({
            _id: subject,
            role: UserRole.Member,
            status: UserStatus.Active,
          })
          .session(session))
      )
        throw new NotFoundException('Active member required');
      const row = await new this.reviews({
        author: oid(actor),
        subject,
        staffAuthored: true,
        rating: dto.rating,
        text: dto.text.trim(),
      }).save({ session });
      return row._id;
    });
  }
  removeReview(actor: string, id: string) {
    const _id = oid(id);
    return this.write(actor, Action.ReviewDeleted, async (session) => {
      const row = await this.reviews.updateOne(
        { _id, removedAt: null },
        { $set: { removedAt: new Date() }, $unset: { text: 1 } },
        { session },
      );
      if (!row.matchedCount) throw new NotFoundException('Review unavailable');
      return _id;
    });
  }
  async listDrafts(actor: string, q: PageDto) {
    const rows = await this.drafts
      .find({ owner: oid(actor), ...older(q) })
      .sort({ _id: -1 })
      .limit(q.limit + 1);
    return page(rows, q.limit, (r) => ({
      id: String(r._id),
      title: r.title,
      copy: r.copy,
      url: r.url,
      updatedAt: r.updatedAt,
    }));
  }
  createDraft(actor: string, dto: DraftDto) {
    return this.write(actor, Action.DraftAdded, async (session) => {
      const row = await new this.drafts({
        owner: oid(actor),
        title: dto.title.trim(),
        copy: dto.copy.trim(),
        url: dto.url,
      }).save({ session });
      return row._id;
    });
  }
  removeDraft(actor: string, id: string) {
    const _id = oid(id);
    return this.write(actor, Action.DraftDeleted, async (session) => {
      const result = await this.drafts.deleteOne(
        { _id, owner: oid(actor) },
        { session },
      );
      if (!result.deletedCount)
        throw new NotFoundException('Draft unavailable');
      return _id;
    });
  }
}
