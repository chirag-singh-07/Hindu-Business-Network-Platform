import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { Message, Review, Draft } from '../community/community.schema';
import { oid, older, page } from '../community/community.service';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import { MembershipService } from '../membership/membership.service';
import {
  Post,
  PostStatus,
  PostVisibility,
} from '../social/schemas/post.schema';
import { PostComment } from '../social/schemas/post-comment.schema';
import { PostReaction } from '../social/schemas/post-reaction.schema';
import type { SocialQueryDto } from './dto/admin.dto';
import type { PageDto } from '../community/community.dto';

const dayMs = 86400000;
function period(days: number) {
  const end = new Date();
  const start = new Date(end);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const dates = Array.from({ length: days }, (_, i) =>
    new Date(start.valueOf() + i * dayMs).toISOString().slice(0, 10),
  );
  return { dates, createdAt: { $gte: start, $lte: end } };
}
const day = {
  $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone: 'UTC' },
};
const countIf = (condition: unknown) => ({
  $sum: { $cond: [condition, 1, 0] },
});
const present = (key: string) => ({ $ne: [{ $ifNull: [key, null] }, null] });
const published = { status: PostStatus.Published };
const publicPost = { ...published, visibility: PostVisibility.Public };

@Injectable()
export class InsightsService {
  constructor(
    @InjectModel('DirectMessage') private readonly messages: Model<Message>,
    @InjectModel('PeerReview') private readonly reviews: Model<Review>,
    @InjectModel('AdDraft') private readonly drafts: Model<Draft>,
    @InjectModel(Post.name) private readonly posts: Model<Post>,
    @InjectModel(PostComment.name)
    private readonly comments: Model<PostComment>,
    @InjectModel(PostReaction.name) private readonly likes: Model<PostReaction>,
    @InjectModel(User.name) private readonly users: Model<User>,
    @Inject(MembershipService) private readonly membership: MembershipService,
  ) {}

  async messaging(days: number) {
    const { dates, createdAt } = period(days);
    const rows = await this.messages.aggregate<{
      _id: string;
      sent: number;
      delivered: number;
      read: number;
    }>([
      { $match: { createdAt, removedAt: null } },
      {
        $group: {
          _id: day,
          sent: { $sum: 1 },
          delivered: countIf({
            $or: [present('$deliveredAt'), present('$readAt')],
          }),
          read: countIf(present('$readAt')),
        },
      },
    ]);
    return {
      daily: dates.map((date) => {
        const row = rows.find((r) => r._id === date);
        return {
          date,
          sent: row?.sent ?? 0,
          delivered: row?.delivered ?? 0,
          read: row?.read ?? 0,
        };
      }),
    };
  }

  async ratings(days: number) {
    const { dates, createdAt } = period(days);
    const rows = await this.reviews.aggregate<{
      _id: { date: string; stars: number };
      count: number;
    }>([
      { $match: { createdAt, removedAt: null } },
      { $group: { _id: { date: day, stars: '$rating' }, count: { $sum: 1 } } },
    ]);
    const daily = dates.map((date) => ({
      date,
      ratings: [1, 2, 3, 4, 5].map(
        (stars) =>
          rows.find((r) => r._id.date === date && r._id.stars === stars)
            ?.count ?? 0,
      ),
    }));
    return { daily };
  }

  async advertising(days: number) {
    const { dates, createdAt } = period(days);
    const [total, rows] = await Promise.all([
      this.drafts.countDocuments(),
      this.drafts.aggregate<{ _id: string; created: number; edited: number }>([
        { $match: { createdAt } },
        {
          $group: {
            _id: day,
            created: { $sum: 1 },
            edited: countIf({ $gt: ['$updatedAt', '$createdAt'] }),
          },
        },
      ]),
    ]);
    return {
      total,
      daily: dates.map((date) => {
        const row = rows.find((r) => r._id === date);
        return { date, created: row?.created ?? 0, edited: row?.edited ?? 0 };
      }),
    };
  }

  async access(id: string) {
    const member = await this.users
      .findOne({
        _id: oid(id),
        role: UserRole.Member,
        status: { $ne: UserStatus.Deleted },
      })
      .select('status')
      .lean();
    if (!member) throw new NotFoundException('Member unavailable');
    const current = await this.membership.getCurrentMembership(id);
    return { ...current, accountStatus: member.status };
  }

  async feed(q: SocialQueryDto) {
    const search = q.q?.trim();
    const filter = {
      ...publicPost,
      ...(search
        ? {
            content: new RegExp(
              search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
              'i',
            ),
          }
        : {}),
    };
    const [rows, total, membersOnly] = await Promise.all([
      this.posts
        .find({ ...filter, ...older(q) })
        .sort({ _id: -1 })
        .limit(q.limit + 1)
        .select('content createdAt')
        .lean(),
      this.posts.countDocuments(filter),
      this.posts.countDocuments({
        ...published,
        visibility: PostVisibility.Members,
      }),
    ]);
    const ids = rows.slice(0, q.limit).map((r) => r._id);
    const match = { postId: { $in: ids } };
    const group = { $group: { _id: '$postId', count: { $sum: 1 } } };
    type Counts = { _id: Post['_id']; count: number };
    const [comments, likes] = await Promise.all([
      this.comments.aggregate<Counts>([
        { $match: { ...match, ...published } },
        group,
      ]),
      this.likes.aggregate<Counts>([{ $match: match }, group]),
    ]);
    return {
      total,
      membersOnly,
      ...page(rows, q.limit, (r) => ({
        id: String(r._id),
        content: r.content,
        createdAt: r.createdAt,
        comments: comments.find((c) => c._id.equals(r._id))?.count ?? 0,
        likes: likes.find((c) => c._id.equals(r._id))?.count ?? 0,
      })),
    };
  }

  async replies(id: string, q: PageDto) {
    const postId = oid(id);
    if (!(await this.posts.exists({ _id: postId, ...publicPost })))
      throw new NotFoundException('Public post unavailable');
    const rows = await this.comments
      .find({ postId, ...published, ...older(q) })
      .select('content createdAt')
      .sort({ _id: -1 })
      .limit(q.limit + 1)
      .lean();
    return page(rows, q.limit, (r) => ({
      id: String(r._id),
      content: r.content,
      createdAt: r.createdAt,
    }));
  }
}
