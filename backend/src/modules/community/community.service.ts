import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Optional,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Post, PostStatus } from '../social/schemas/post.schema';
import type { Device } from './community.schema';
import type { DeviceDto, RankingDto } from './community.dto';
import type { Model, PipelineStage } from 'mongoose';
import {
  Connection,
  ConnectionStatus,
} from '../connections/schemas/connection.schema';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import { BusinessLead } from '../business-leads/business-lead.schema';
import { MemberNotice, type MemberNoticeKind } from './member-notice.schema';
import { Subscription, SubscriptionStatus } from '../membership/schemas/subscription.schema';
import { createHash } from 'node:crypto';
import {
  MemberProfile,
  MemberProfileVisibility,
} from '../members/schemas/member-profile.schema';
import { MembershipService } from '../membership/membership.service';
import type {
  Block,
  Follow,
  Draft,
  Message,
  Review,
  Preferences,
  Deletion,
} from './community.schema';
import { EventEmitter } from 'node:events';
import { ratingBadges } from './reputation';
import type {
  MessageDto,
  PreferencesDto,
  HistoryDto,
  PageDto,
  SearchDto,
  DraftDto,
  ReviewDto,
} from './community.dto';

export function oid(value: string) {
  if (!/^[a-f\d]{24}$/i.test(value))
    throw new BadRequestException('Invalid ID');
  return new Types.ObjectId(value);
}
export function older({ before }: PageDto) {
  return before ? { _id: { $lt: oid(before) } } : {};
}
export function page<T extends { _id: Types.ObjectId }, R>(
  rows: T[],
  limit: number,
  view: (row: T) => R,
) {
  return {
    items: rows.slice(0, limit).map(view),
    nextCursor: rows.length > limit ? String(rows[limit - 1]!._id) : null,
  };
}
function messageView(m: Message & { _id: Types.ObjectId }) {
  return {
    id: String(m._id),
    senderId: String(m.sender),
    recipientId: String(m.recipient),
    clientId: m.clientId,
    text: m.removedAt ? null : m.text,
    createdAt: m.createdAt,
    deliveredAt: m.deliveredAt ?? null,
    readAt: m.readAt ?? null,
  };
}
function draftView(d: Draft & { _id: Types.ObjectId }) {
  return {
    id: String(d._id),
    title: d.title,
    copy: d.copy,
    url: d.url,
    status: 'draft',
    updatedAt: d.updatedAt,
  };
}
@Injectable()
export class CommunityService {
  readonly changes = new EventEmitter();
  constructor(
    @InjectModel('DeviceToken') private readonly tokens: Model<Device>,
    @InjectModel(Post.name) private readonly posts: Model<Post>,
    @InjectModel(Connection.name)
    private readonly connections: Model<Connection>,
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(MemberProfile.name)
    private readonly profiles: Model<MemberProfile>,
    @InjectModel('MemberFollow') private readonly follows: Model<Follow>,
    @InjectModel('MemberBlock') private readonly blocks: Model<Block>,
    @InjectModel('DirectMessage') private readonly messages: Model<Message>,
    @InjectModel('PeerReview') private readonly reviews: Model<Review>,
    @InjectModel('AdDraft') private readonly drafts: Model<Draft>,
    @InjectModel('NotificationPreferences')
    private readonly preferences: Model<Preferences>,
    @InjectModel('DeletionRequest') private readonly deletions: Model<Deletion>,
    @Inject(MembershipService) private readonly membership: MembershipService,
    @Optional() @InjectModel(BusinessLead.name) private readonly leads?: Model<BusinessLead>,
    @Optional() @InjectModel(MemberNotice.name) private readonly notices?: Model<MemberNotice>,
    @Optional() @InjectModel(Subscription.name) private readonly subscriptions?: Model<Subscription>,
  ) {}
  private async membershipNotices(me: Types.ObjectId): Promise<Date | null> {
    if (!this.notices || !this.subscriptions) return null;
    const subscription = await this.subscriptions.findOne({ userId: me, status: SubscriptionStatus.Active })
      .select('_id currentPeriodEnd').lean();
    if (!subscription) return null;
    const end = subscription.currentPeriodEnd;
    const remaining = end.getTime() - Date.now();
    const day = 86400000;
    const kinds: { kind: 'membership-renewal-week' | 'membership-renewal-day' | 'membership-expired'; title: string }[] = [];
    if (remaining > day && remaining <= 7 * day)
      kinds.push({ kind: 'membership-renewal-week', title: 'Premium expires within 7 days. Renew to keep your benefits.' });
    if (remaining > 0 && remaining <= day)
      kinds.push({ kind: 'membership-renewal-day', title: 'Premium expires within 24 hours. Renew to keep your benefits.' });
    if (remaining <= 0 && remaining > -30 * day)
      kinds.push({ kind: 'membership-expired', title: 'Your Premium period has ended. Renew to restore your benefits.' });
    for (const notice of kinds) {
      const digest = createHash('sha256').update(`${subscription._id}:${end.toISOString()}:${notice.kind}`).digest('hex').slice(0, 24);
      await this.notices.updateOne({ ownerId: me, kind: notice.kind, relatedId: new Types.ObjectId(digest) },
        { $setOnInsert: { title: notice.title, periodEnd: end } }, { upsert: true });
    }
    return end;
  }
  private async hidden(me: Types.ObjectId) {
    const blocks = await this.blocks
      .find({ $or: [{ owner: me }, { peer: me }] })
      .select('owner peer')
      .lean();
    return blocks.map((b) => (b.owner.equals(me) ? b.peer : b.owner));
  }
  async directory(user: string, q: SearchDto, suggestions = false) {
    const me = oid(user);
    const filters = q.city || q.state;
    if (filters)
      await this.membership.requireEntitlement(
        user,
        'directory.advanced_filters',
      );
    const excluded = [me, ...(await this.hidden(me))];
    if (suggestions) {
      const [following, links] = await Promise.all([
        this.follows.distinct('peer', { owner: me }),
        this.connections
          .find({
            status: {
              $in: [ConnectionStatus.Accepted, ConnectionStatus.Pending],
            },
            $or: [{ memberAId: me }, { memberBId: me }],
          })
          .select('memberAId memberBId')
          .lean(),
      ]);
      excluded.push(
        ...following,
        ...links.map((l) =>
          l.memberAId.equals(me) ? l.memberBId : l.memberAId,
        ),
      );
    }
    const term = q.q?.trim().replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&');
    const rows = await this.profiles.aggregate<{
      _id: Types.ObjectId;
      userId: Types.ObjectId;
      displayName: string;
      headline: string;
    }>([
      {
        $match: {
          ...older(q),
          visibility: MemberProfileVisibility.Members,
          userId: { $nin: excluded },
          ...(filters ? { locationVisibility: 'members' } : {}),
          ...(q.city ? { city: q.city.trim() } : {}),
          ...(q.state ? { state: q.state.trim() } : {}),
          ...(term ? { displayName: new RegExp(term, 'i') } : {}),
        },
      },
      { $sort: { _id: -1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          pipeline: [
            { $match: { status: UserStatus.Active, role: UserRole.Member } },
            { $project: { _id: 1 } },
          ],
          as: 'account',
        },
      },
      { $match: { 'account.0': { $exists: true } } },
      { $limit: q.limit + 1 },
      { $project: { userId: 1, displayName: 1, headline: 1 } },
    ]);
    return this.people(me, rows, q.limit);
  }
  async follow(user: string, peer: string, enabled: boolean) {
    const owner = oid(user),
      target = oid(peer);
    if (owner.equals(target))
      throw new BadRequestException('Choose a different member');
    const key = { owner, peer: target };
    if (!enabled) {
      await this.follows.deleteOne(key);
      return { following: false };
    }
    const [active, profile, blocked] = await Promise.all([
      this.users.exists({
        _id: target,
        status: UserStatus.Active,
        role: UserRole.Member,
      }),
      this.profiles.exists({
        userId: target,
        visibility: MemberProfileVisibility.Members,
      }),
      this.blocks.exists({ $or: [key, { owner: target, peer: owner }] }),
    ]);
    if (!active || !profile || blocked)
      throw new NotFoundException('Member unavailable');
    await this.follows.updateOne(key, { $setOnInsert: key }, { upsert: true });
    return { following: true };
  }
  private async followPipeline(
    me: Types.ObjectId,
    q: PageDto,
    incoming: boolean,
  ): Promise<PipelineStage[]> {
    return [
      { $match: { ...older(q), ...(incoming ? { peer: me } : { owner: me }) } },
      { $sort: { _id: -1 } },
      { $set: { userId: incoming ? '$owner' : '$peer' } },
      { $match: { userId: { $nin: await this.hidden(me) } } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          pipeline: [
            { $match: { status: UserStatus.Active, role: UserRole.Member } },
            { $project: { _id: 1 } },
          ],
          as: 'account',
        },
      },
      { $match: { 'account.0': { $exists: true } } },
      {
        $lookup: {
          from: this.profiles.collection.name,
          localField: 'userId',
          foreignField: 'userId',
          pipeline: [
            { $match: { visibility: MemberProfileVisibility.Members } },
            { $project: { displayName: 1, headline: 1 } },
          ],
          as: 'profile',
        },
      },
      { $unwind: '$profile' },
    ];
  }
  async followList(user: string, q: PageDto, incoming: boolean) {
    const me = oid(user);
    const rows = await this.follows.aggregate<{
      _id: Types.ObjectId;
      userId: Types.ObjectId;
      displayName: string;
      headline: string;
    }>([
      ...(await this.followPipeline(me, q, incoming)),
      { $limit: q.limit + 1 },
      {
        $project: {
          userId: 1,
          displayName: '$profile.displayName',
          headline: '$profile.headline',
        },
      },
    ]);
    return this.people(me, rows, q.limit);
  }
  private async people(
    me: Types.ObjectId,
    rows: {
      _id: Types.ObjectId;
      userId: Types.ObjectId;
      displayName: string;
      headline: string;
    }[],
    limit: number,
  ) {
    const ids = rows.map((r) => r.userId);
    const [following, connections] = await Promise.all([
      this.follows
        .find({ owner: me, peer: { $in: ids } })
        .select('peer')
        .lean(),
      this.connections
        .find({
          status: {
            $in: [ConnectionStatus.Pending, ConnectionStatus.Accepted],
          },
          $or: [
            { memberAId: me, memberBId: { $in: ids } },
            { memberBId: me, memberAId: { $in: ids } },
          ],
        })
        .lean(),
    ]);
    return page(rows, limit, (r) => {
      const connection = connections.find(
        (c) => c.memberAId.equals(r.userId) || c.memberBId.equals(r.userId),
      );
      return {
        userId: String(r.userId),
        displayName: r.displayName,
        headline: r.headline,
        following: following.some((f) => f.peer.equals(r.userId)),
        connection: connection
          ? connection.status === ConnectionStatus.Accepted
            ? 'accepted'
            : connection.requestedById.equals(me)
              ? 'outgoing'
              : 'incoming'
          : null,
      };
    });
  }
  async block(user: string, peer: string, enabled: boolean) {
    const owner = oid(user),
      target = oid(peer);
    if (owner.equals(target))
      throw new BadRequestException('Choose a different member');
    if (enabled) {
      if (
        !(await this.users.exists({
          _id: target,
          role: UserRole.Member,
          status: UserStatus.Active,
        }))
      )
        throw new NotFoundException();
      await this.blocks.updateOne(
        { owner, peer: target },
        { $setOnInsert: { owner, peer: target } },
        { upsert: true },
      );
      await this.follows.deleteMany({
        $or: [
          { owner, peer: target },
          { owner: target, peer: owner },
        ],
      });
      await this.connections.updateMany(
        {
          $or: [
            { memberAId: owner, memberBId: target },
            { memberAId: target, memberBId: owner },
          ],
        },
        { $set: { status: ConnectionStatus.Removed, respondedAt: new Date() } },
      );
    } else await this.blocks.deleteOne({ owner, peer: target });
    return { blocked: enabled };
  }
  async listBlocks(user: string, q: PageDto) {
    const rows = await this.blocks
      .find({ owner: oid(user), ...older(q) })
      .sort({ _id: -1 })
      .limit(q.limit + 1);
    return page(rows, q.limit, (r) => ({ userId: String(r.peer) }));
  }
  async pair(user: string, peer: string, chat = true) {
    const me = oid(user),
      other = oid(peer);
    if (me.equals(other))
      throw new BadRequestException('Choose a different member');
    const [active, blocked, connected] = await Promise.all([
      this.users.exists({
        _id: other,
        status: UserStatus.Active,
        role: UserRole.Member,
      }),
      this.blocks.exists({
        $or: [
          { owner: me, peer: other },
          { owner: other, peer: me },
        ],
      }),
      this.connections.exists({
        status: ConnectionStatus.Accepted,
        $or: [
          { memberAId: me, memberBId: other },
          { memberAId: other, memberBId: me },
        ],
      }),
    ]);
    if (!active || blocked || !connected)
      throw new NotFoundException('Connection unavailable');
    if (chat) await this.membership.requireEntitlement(user, 'chat.send');
    return { me, other };
  }
  async send(user: string, peer: string, input: MessageDto) {
    const { me: sender, other: recipient } = await this.pair(user, peer);
    const key = { sender, clientId: input.clientId.toLowerCase() };
    const result = await this.messages.findOneAndUpdate(
      key,
      {
        $setOnInsert: {
          ...key,
          recipient,
          text: input.text.trim(),
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      {
        upsert: true,
        returnDocument: 'after',
        timestamps: false,
        includeResultMetadata: true,
        setDefaultsOnInsert: true,
      },
    );
    const message = result.value;
    if (
      !message ||
      !message.recipient.equals(recipient) ||
      message.text !== input.text.trim() ||
      message.removedAt
    )
      throw new ConflictException('Message ID already used');
    if (result.lastErrorObject?.upserted)
      this.changes.emit('change', {
        type: 'message.created',
        user,
        peer: String(recipient),
        id: String(message._id),
      });
    return messageView(message);
  }
  async history(user: string, peer: string, q: HistoryDto) {
    if (q.before && q.after) throw new BadRequestException('Choose one cursor');
    const { me, other } = await this.pair(user, peer);
    const rows = await this.messages
      .find({
        ...(q.after ? { _id: { $gt: oid(q.after) } } : older(q)),
        $or: [
          { sender: me, recipient: other },
          { sender: other, recipient: me },
        ],
      })
      .sort({ _id: q.after ? 1 : -1 })
      .limit(q.limit + 1);
    return page(rows, q.limit, messageView);
  }
  async receipt(user: string, id: string, state: string, peer?: string) {
    if (!['delivered', 'read'].includes(state))
      throw new BadRequestException('Invalid receipt');
    const key = {
      _id: oid(id),
      recipient: oid(user),
      removedAt: null,
      ...(peer ? { sender: oid(peer) } : {}),
    };
    const message = await this.messages.findOne(key).select('sender');
    if (!message) throw new NotFoundException();
    await this.pair(user, String(message.sender));
    const now = new Date();
    const delivery = await this.messages.updateOne(
      { ...key, deliveredAt: null },
      { $set: { deliveredAt: now } },
    );
    const changed =
      state === 'read'
        ? await this.messages.updateOne(
            { ...key, readAt: null },
            { $set: { readAt: now } },
          )
        : delivery;
    if (changed.modifiedCount)
      this.changes.emit('change', {
        type: 'message.' + state,
        user,
        peer: String(message.sender),
        id,
      });
    return { state };
  }
  async inbox(user: string, q: PageDto, unreadOnly = false) {
    const me = oid(user);
    await this.membership.requireEntitlement(user, 'chat.send');
    const rows = await this.messages.aggregate<{
      _id: Types.ObjectId;
      peer: Types.ObjectId;
      unread: number;
      createdAt: Date;
    }>([
      {
        $match: {
          removedAt: null,
          ...(unreadOnly
            ? { recipient: me, readAt: null }
            : { $or: [{ recipient: me }, { sender: me }] }),
        },
      },
      { $sort: { _id: -1 } },
      {
        $group: {
          _id: {
            $cond: [{ $eq: ['$recipient', me] }, '$sender', '$recipient'],
          },
          last: { $first: '$_id' },
          createdAt: { $first: '$createdAt' },
          unread: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$recipient', me] },
                    { $eq: [{ $ifNull: ['$readAt', null] }, null] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
      { $project: { peer: '$_id', _id: '$last', createdAt: 1, unread: 1 } },
      { $match: { ...older(q), peer: { $nin: await this.hidden(me) } } },
      {
        $lookup: {
          from: 'users',
          localField: 'peer',
          foreignField: '_id',
          pipeline: [
            { $match: { status: UserStatus.Active, role: UserRole.Member } },
            { $project: { _id: 1 } },
          ],
          as: 'u',
        },
      },
      {
        $lookup: {
          from: 'connections',
          let: { p: '$peer' },
          pipeline: [
            {
              $match: {
                status: ConnectionStatus.Accepted,
                $expr: {
                  $or: [
                    {
                      $and: [
                        { $eq: ['$memberAId', me] },
                        { $eq: ['$memberBId', '$$p'] },
                      ],
                    },
                    {
                      $and: [
                        { $eq: ['$memberBId', me] },
                        { $eq: ['$memberAId', '$$p'] },
                      ],
                    },
                  ],
                },
              },
            },
            { $project: { _id: 1 } },
          ],
          as: 'pair',
        },
      },
      { $match: { 'u.0': { $exists: true }, 'pair.0': { $exists: true } } },
      { $sort: { _id: -1 } },
      { $limit: q.limit + 1 },
    ]);
    return page(rows, q.limit, (r) => ({
      peerId: String(r.peer),
      lastMessageId: String(r._id),
      unread: r.unread,
      updatedAt: r.createdAt,
    }));
  }
  async stats(user: string) {
    const me = oid(user);
    const count = async (incoming: boolean) => {
      const result = await this.follows.aggregate<{ n: number }>([
        ...(await this.followPipeline(me, { limit: 1 }, incoming)),
        { $count: 'n' },
      ]);
      return result[0]?.n ?? 0;
    };
    const [followers, following, posts, membership] = await Promise.all([
      count(true),
      count(false),
      this.posts.countDocuments({ authorId: me, status: PostStatus.Published }),
      this.membership.getCurrentMembership(user),
    ]);
    return {
      followers,
      following,
      posts,
      badges: membership.tier === 'premium' ? ['premium'] : [],
    };
  }
  async peerStats(viewer: string, peer: string) {
    const viewerId = oid(viewer);
    const peerId = oid(peer);
    const [account, profile, blocked] = await Promise.all([
      this.users.exists({
        _id: peerId,
        status: UserStatus.Active,
        role: UserRole.Member,
      }),
      this.profiles.exists({
        userId: peerId,
        visibility: MemberProfileVisibility.Members,
      }),
      this.blocks.exists({
        $or: [
          { owner: viewerId, peer: peerId },
          { owner: peerId, peer: viewerId },
        ],
      }),
    ]);
    if (!account || !profile || blocked)
      throw new NotFoundException('Member unavailable');
    const count = async (incoming: boolean) => {
      const result = await this.follows.aggregate<{ n: number }>([
        ...(await this.followPipeline(peerId, { limit: 1 }, incoming)),
        { $count: 'n' },
      ]);
      return result[0]?.n ?? 0;
    };
    const [followers, following, posts] = await Promise.all([
      count(true),
      count(false),
      this.posts.countDocuments({
        authorId: peerId,
        status: PostStatus.Published,
        staffAuthored: { $ne: true },
      }),
    ]);
    return { followers, following, posts };
  }
  async rankings(user: string, q: RankingDto) {
    const excluded = await this.hidden(oid(user));
    const now = new Date();
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    const active = (field: string): PipelineStage[] => [
      {
        $lookup: {
          from: 'users',
          localField: field,
          foreignField: '_id',
          pipeline: [
            { $match: { role: UserRole.Member, status: UserStatus.Active } },
            { $project: { _id: 1 } },
          ],
          as: 'active',
        },
      },
      { $match: { 'active.0': { $exists: true } } },
    ];
    const items = await this.reviews.aggregate<{
      userId: string;
      displayName: string;
      count: number;
      average: number;
    }>([
      {
        $match: {
          author: { $nin: excluded },
          subject: { $nin: excluded },
          removedAt: null,
          staffAuthored: { $ne: true },
          ...(q.period === 'month' ? { createdAt: { $gte: start } } : {}),
        },
      },
      ...active('author'),
      {
        $group: {
          _id: '$subject',
          average: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gte: 3 } } },
      ...active('_id'),
      {
        $lookup: {
          from: this.profiles.collection.name,
          localField: '_id',
          foreignField: 'userId',
          pipeline: [
            { $match: { visibility: MemberProfileVisibility.Members } },
            { $project: { displayName: 1 } },
          ],
          as: 'profile',
        },
      },
      { $unwind: '$profile' },
      { $sort: { average: -1, count: -1, _id: 1 } },
      { $limit: q.limit },
      {
        $project: {
          _id: 0,
          userId: { $toString: '$_id' },
          displayName: '$profile.displayName',
          average: 1,
          count: 1,
        },
      },
    ]);
    return {
      period: q.period,
      minimumReviews: 3,
      items: items.map((item) => ({ ...item, badges: ratingBadges(item) })),
    };
  }
  async devices(user: string) {
    const rows = await this.tokens
      .find({ owner: oid(user), expiresAt: { $gt: new Date() } })
      .sort({ updatedAt: -1 })
      .limit(50);
    return {
      items: rows.map((r) => ({
        id: String(r._id),
        platform: r.platform,
        expiresAt: r.expiresAt,
      })),
    };
  }
  async registerDevice(user: string, d: DeviceDto) {
    const owner = oid(user);
    const expiresAt = new Date(Date.now() + 90 * 86400000);
    try {
      const row = await this.tokens.findOneAndUpdate(
        { owner, token: d.token },
        { $set: { platform: d.platform, expiresAt } },
        { upsert: true, returnDocument: 'after' },
      );
      return { id: String(row._id), platform: row.platform, expiresAt };
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new ConflictException('Device unavailable');
      throw error;
    }
  }
  async unregister(user: string, id: string) {
    await this.tokens.deleteOne({ _id: oid(id), owner: oid(user) });
    return { removed: true };
  }
  async alerts(user: string, q: PageDto) {
    const me = oid(user);
    const membershipPeriodEnd = await this.membershipNotices(me);
    const membershipKinds: MemberNoticeKind[] = ['membership-renewal-week', 'membership-renewal-day', 'membership-expired'];
    const [prefs, hidden] = await Promise.all([
      this.preferences.findOne({ owner: me }).lean(),
      this.hidden(me),
    ]);
    const [requests, reviews, chat, leads, notices] = await Promise.all([
      prefs?.connections === false
        ? []
        : this.connections
            .find({
              ...older(q),
              status: ConnectionStatus.Pending,
              requestedById: { $nin: [me, ...hidden] },
              $or: [{ memberAId: me }, { memberBId: me }],
            })
            .select('_id requestedAt')
            .sort({ _id: -1 })
            .limit(q.limit + 1),
      prefs?.reviews === false
        ? []
        : this.reviews
            .find({
              ...older(q),
              subject: me,
              removedAt: null,
              author: { $nin: hidden },
            })
            .select('_id createdAt')
            .sort({ _id: -1 })
            .limit(q.limit + 1),
      prefs?.messages !== false &&
      (await this.membership.hasEntitlement(user, 'chat.send'))
        ? this.inbox(user, { ...q, limit: q.limit + 1 }, true)
        : null,
      this.leads ? this.leads.find({ ...older(q), recipientId: me, senderId: { $nin: hidden } })
        .select('_id createdAt').sort({ _id: -1 }).limit(q.limit + 1) : [],
      this.notices ? this.notices.find({ ...older(q), ownerId: me, $or: [
        { kind: { $nin: membershipKinds } },
        ...(membershipPeriodEnd ? [{ kind: { $in: membershipKinds }, periodEnd: membershipPeriodEnd }] : []),
      ] })
        .select('_id kind title createdAt').sort({ _id: -1 }).limit(q.limit + 1) : [],
    ]);
    const entries = [
      ...requests.map((r) => ({
        _id: r._id,
        kind: 'connection',
        createdAt: r.requestedAt,
      })),
      ...reviews.map((r) => ({
        _id: r._id,
        kind: 'review',
        createdAt: r.createdAt,
      })),
      ...leads.map((r) => ({ _id: r._id, kind: 'business-lead', createdAt: r.createdAt })),
      ...notices.map((r) => ({ _id: r._id, kind: r.kind, title: r.title, createdAt: r.createdAt })),
      ...(chat?.items ?? []).map((r) => ({
        _id: oid(r.lastMessageId),
        kind: 'message',
        createdAt: r.updatedAt,
      })),
    ].sort((a, b) => String(b._id).localeCompare(String(a._id)));
    return page(entries, q.limit, (r) => ({
      id: String(r._id),
      kind: r.kind,
      ...('title' in r ? { title: r.title } : {}),
      createdAt: r.createdAt,
      seen: !!prefs?.seenThrough && String(r._id) <= String(prefs.seenThrough),
    }));
  }
  async seen(user: string, id: string) {
    const through = oid(id);
    if (through.getTimestamp().getTime() > Date.now())
      throw new BadRequestException('Invalid notification');
    await this.preferences.updateOne(
      { owner: oid(user) },
      { $max: { seenThrough: through } },
      { upsert: true },
    );
    return { seenThrough: String(through) };
  }
  async settings(
    user: string,
    input?: PreferencesDto,
  ): Promise<PreferencesDto> {
    const owner = oid(user);
    const prefs = input
      ? await this.preferences.findOneAndUpdate(
          { owner },
          { $set: input },
          { upsert: true, returnDocument: 'after' },
        )
      : await this.preferences.findOne({ owner }).lean();
    return {
      messages: prefs?.messages ?? true,
      connections: prefs?.connections ?? true,
      reviews: prefs?.reviews ?? true,
      typing: prefs?.typing ?? false,
      presence: prefs?.presence ?? false,
    };
  }
  async deletion(user: string, reason?: string) {
    const owner = oid(user);
    const row = reason
      ? await this.deletions.findOneAndUpdate(
          { owner },
          { $set: { reason: reason.trim() } },
          { upsert: true, returnDocument: 'after' },
        )
      : await this.deletions.findOne({ owner });
    return { pending: !!row, requestedAt: row?.createdAt ?? null };
  }
  async cancelDeletion(user: string) {
    await this.deletions.deleteOne({ owner: oid(user) });
    return { pending: false };
  }
  async deletionQueue(q: PageDto) {
    const rows = await this.deletions
      .find(older(q))
      .sort({ _id: -1 })
      .limit(q.limit + 1);
    return page(rows, q.limit, (r) => ({
      userId: String(r.owner),
      reason: r.reason,
      requestedAt: r.createdAt,
    }));
  }
  async notifications(user: string) {
    const me = oid(user);
    const prefs = await this.settings(user);
    const [requests, reviews, chat] = await Promise.all([
      prefs.connections
        ? this.connections.countDocuments({
            status: ConnectionStatus.Pending,
            requestedById: { $ne: me },
            $or: [{ memberAId: me }, { memberBId: me }],
          })
        : 0,
      prefs.reviews
        ? this.reviews.countDocuments({
            subject: me,
            removedAt: null,
            author: { $nin: await this.hidden(me) },
          })
        : 0,
      prefs.messages
        ? this.membership
            .hasEntitlement(user, 'chat.send')
            .then((enabled) =>
              enabled ? this.inbox(user, { limit: 50 }) : null,
            )
        : null,
    ]);
    return {
      pendingRequests: requests,
      receivedReviews: reviews,
      conversations: chat?.items ?? [],
      moreConversations: !!chat?.nextCursor,
    };
  }
  async review(user: string, subject: string, input: ReviewDto) {
    const { me, other } = await this.pair(user, subject, false);
    try {
      const row = await this.reviews.create({
        author: me,
        subject: other,
        rating: input.rating,
        text: input.text,
      });
      return { id: String(row._id) };
    } catch (e) {
      if ((e as { code?: number }).code === 11000)
        throw new ConflictException('Already reviewed');
      throw e;
    }
  }
  async reputation(user: string, subject: string, q: PageDto) {
    const me = oid(user),
      target = oid(subject),
      hidden = await this.hidden(me);
    if (
      hidden.some((id) => id.equals(target)) ||
      !(await this.users.exists({
        _id: target,
        role: UserRole.Member,
        status: UserStatus.Active,
      })) ||
      (!me.equals(target) &&
        !(await this.profiles.exists({
          userId: target,
          visibility: MemberProfileVisibility.Members,
        })))
    )
      throw new NotFoundException();
    const filter = {
      subject: target,
      removedAt: null,
      author: { $nin: hidden },
    };
    const [rows, stats] = await Promise.all([
      this.reviews
        .find({ ...filter, ...older(q) })
        .sort({ _id: -1 })
        .limit(q.limit + 1),
      this.reviews.aggregate<{ average: number; count: number }>([
        { $match: { ...filter, staffAuthored: { $ne: true } } },
        {
          $group: {
            _id: null,
            average: { $avg: '$rating' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);
    return {
      ...page(rows, q.limit, (r) => ({
        id: String(r._id),
        rating: r.rating,
        staffAuthored: !!r.staffAuthored,
        text: r.text,
        createdAt: r.createdAt,
        mine: me.equals(r.author),
      })),
      count: stats[0]?.count ?? 0,
      average: stats[0]?.average ?? null,
    };
  }
  async withdraw(user: string, id: string) {
    const row = await this.reviews.findOneAndUpdate(
      { _id: oid(id), author: oid(user), removedAt: null },
      { $set: { removedAt: new Date() }, $unset: { text: 1 } },
    );
    if (!row) throw new NotFoundException();
    return { removed: true };
  }
  async draftsFor(user: string, q: PageDto) {
    return page(
      await this.drafts
        .find({ owner: oid(user), ...older(q) })
        .sort({ _id: -1 })
        .limit(q.limit + 1),
      q.limit,
      draftView,
    );
  }
  async save(user: string, input: DraftDto, id?: string) {
    const owner = oid(user);
    const row = id
      ? await this.drafts.findOneAndUpdate(
          { _id: oid(id), owner },
          { $set: { title: input.title, copy: input.copy, url: input.url } },
          { returnDocument: 'after', runValidators: true },
        )
      : await this.drafts.create({
          owner,
          title: input.title,
          copy: input.copy,
          url: input.url,
        });
    if (!row) throw new NotFoundException();
    return draftView(row);
  }
  async discard(user: string, id: string) {
    if (
      !(await this.drafts.deleteOne({ _id: oid(id), owner: oid(user) }))
        .deletedCount
    )
      throw new NotFoundException();
    return { removed: true };
  }
}
