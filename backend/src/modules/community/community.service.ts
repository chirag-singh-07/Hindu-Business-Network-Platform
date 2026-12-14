import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import {
  Connection,
  ConnectionStatus,
} from '../connections/schemas/connection.schema';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import {
  MemberProfile,
  MemberProfileVisibility,
} from '../members/schemas/member-profile.schema';
import { MembershipService } from '../membership/membership.service';
import type { Block, Follow, Draft, Message, Review } from './community.schema';
import type {
  MessageDto,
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
  constructor(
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
    @Inject(MembershipService) private readonly membership: MembershipService,
  ) {}
  private async hidden(me: Types.ObjectId) {
    const blocks = await this.blocks
      .find({ $or: [{ owner: me }, { peer: me }] })
      .select('owner peer')
      .lean();
    return blocks.map((b) => (b.owner.equals(me) ? b.peer : b.owner));
  }
  async directory(user: string, q: SearchDto) {
    const me = oid(user);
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
          userId: { $nin: [me, ...(await this.hidden(me))] },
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
  async followList(user: string, q: PageDto, incoming: boolean) {
    const me = oid(user);
    const rows = await this.follows.aggregate<{
      _id: Types.ObjectId;
      userId: Types.ObjectId;
      displayName: string;
      headline: string;
    }>([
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
  private async pair(user: string, peer: string, chat = true) {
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
    const message = await this.messages.findOneAndUpdate(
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
        setDefaultsOnInsert: true,
      },
    );
    if (
      !message ||
      !message.recipient.equals(recipient) ||
      message.text !== input.text.trim() ||
      message.removedAt
    )
      throw new ConflictException('Message ID already used');
    return messageView(message);
  }
  async history(user: string, peer: string, q: PageDto) {
    const { me, other } = await this.pair(user, peer);
    const rows = await this.messages
      .find({
        ...older(q),
        $or: [
          { sender: me, recipient: other },
          { sender: other, recipient: me },
        ],
      })
      .sort({ _id: -1 })
      .limit(q.limit + 1);
    return page(rows, q.limit, messageView);
  }
  async receipt(user: string, id: string, state: string) {
    if (!['delivered', 'read'].includes(state))
      throw new BadRequestException('Invalid receipt');
    const key = { _id: oid(id), recipient: oid(user), removedAt: null };
    const message = await this.messages.findOne(key).select('sender');
    if (!message) throw new NotFoundException();
    await this.pair(user, String(message.sender));
    const now = new Date();
    await this.messages.updateOne(
      { ...key, deliveredAt: null },
      { $set: { deliveredAt: now } },
    );
    if (state === 'read')
      await this.messages.updateOne(
        { ...key, readAt: null },
        { $set: { readAt: now } },
      );
    return { state };
  }
  async inbox(user: string, q: PageDto) {
    const me = oid(user);
    await this.membership.requireEntitlement(user, 'chat.send');
    const rows = await this.messages.aggregate<{
      _id: Types.ObjectId;
      peer: Types.ObjectId;
      unread: number;
      createdAt: Date;
    }>([
      { $match: { removedAt: null, $or: [{ recipient: me }, { sender: me }] } },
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
  async notifications(user: string) {
    const me = oid(user);
    const [requests, reviews, chat] = await Promise.all([
      this.connections.countDocuments({
        status: ConnectionStatus.Pending,
        requestedById: { $ne: me },
        $or: [{ memberAId: me }, { memberBId: me }],
      }),
      this.reviews.countDocuments({
        subject: me,
        removedAt: null,
        author: { $nin: await this.hidden(me) },
      }),
      this.membership
        .hasEntitlement(user, 'chat.send')
        .then((enabled) => (enabled ? this.inbox(user, { limit: 50 }) : null)),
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
