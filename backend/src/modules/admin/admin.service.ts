import { removePhoto } from '../social/post-image';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type {
  Block,
  Follow,
  Message,
  Review,
  Draft,
  Report,
} from '../community/community.schema';
import type { Connection, Model, QueryFilter } from 'mongoose';
import { AuthSession } from '../identity/schemas/auth-session.schema';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import {
  BusinessProfile,
  BusinessVerificationStatus,
} from '../members/schemas/business-profile.schema';
import { MemberProfile } from '../members/schemas/member-profile.schema';
import { Connection as MemberConnection } from '../connections/schemas/connection.schema';
import { PostComment } from '../social/schemas/post-comment.schema';
import { PostReaction } from '../social/schemas/post-reaction.schema';
import { Post, PostStatus } from '../social/schemas/post.schema';
import {
  Subscription,
  SubscriptionStatus,
} from '../membership/schemas/subscription.schema';
import type {
  AdminMemberListQueryDto,
  BusinessQueryDto,
} from './dto/admin.dto';
import {
  AdminAuditAction,
  AdminAuditLog,
} from './schemas/admin-audit-log.schema';

type MemberCursor = { createdAt: Date; id: Types.ObjectId };

@Injectable()
export class AdminService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(AuthSession.name)
    private readonly sessions: Model<AuthSession>,
    @InjectModel(MemberProfile.name)
    private readonly memberProfiles: Model<MemberProfile>,
    @InjectModel(BusinessProfile.name)
    private readonly businessProfiles: Model<BusinessProfile>,
    @InjectModel(Post.name) private readonly posts: Model<Post>,
    @InjectModel(PostComment.name)
    private readonly comments: Model<PostComment>,
    @InjectModel(PostReaction.name)
    private readonly reactions: Model<PostReaction>,
    @InjectModel(MemberConnection.name)
    private readonly connections: Model<MemberConnection>,
    @InjectModel(Subscription.name)
    private readonly subscriptions: Model<Subscription>,
    @InjectModel(AdminAuditLog.name)
    private readonly auditLogs: Model<AdminAuditLog>,
    @InjectModel('MemberFollow') private readonly follows: Model<Follow>,
    @InjectModel('MemberBlock') private readonly blocks: Model<Block>,
    @InjectModel('DirectMessage') private readonly messages: Model<Message>,
    @InjectModel('PeerReview') private readonly reviews: Model<Review>,
    @InjectModel('ContentReport') private readonly reports: Model<Report>,
    @InjectModel('AdDraft') private readonly drafts: Model<Draft>,
  ) {}

  async businesses(query: BusinessQueryDto) {
    const filter: QueryFilter<BusinessProfile> = {};
    if (query.q?.trim()) {
      const pattern = new RegExp(escapeRegex(query.q.trim()), 'i');
      filter.$or = [{ businessName: pattern }, { industry: pattern }];
    }
    const statuses = Object.values(BusinessVerificationStatus);
    const [counts, rows] = await Promise.all([
      Promise.all(
        statuses.map((verificationStatus) =>
          this.businessProfiles.countDocuments({
            ...filter,
            verificationStatus,
          }),
        ),
      ),
      this.businessProfiles
        .find({
          ...filter,
          ...(query.status === 'all'
            ? {}
            : {
                verificationStatus: query.status as BusinessVerificationStatus,
              }),
          ...(query.before
            ? { _id: { $lt: new Types.ObjectId(query.before) } }
            : {}),
        })
        .sort({ _id: -1 })
        .limit(16)
        .select(
          'businessName businessType industry category verificationStatus createdAt updatedAt',
        )
        .lean(),
    ]);
    return {
      counts: Object.fromEntries(statuses.map((s, i) => [s, counts[i]])),
      items: rows.slice(0, 15).map((r) => ({
        id: String(r._id),
        name: r.businessName,
        type: r.businessType,
        industry: r.industry,
        category: r.category,
        status: r.verificationStatus,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
      nextCursor: rows.length > 15 ? String(rows[14]!._id) : null,
    };
  }

  async getOverview(days: number, now = new Date()) {
    const start = new Date(now);
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - (days - 1));

    const memberBase = { role: UserRole.Member };
    const [
      totalMembers,
      activeMembers,
      pendingMembers,
      suspendedMembers,
      businesses,
      verifiedBusinesses,
      pendingBusinesses,
      registrations,
    ] = await Promise.all([
      this.users.countDocuments({
        ...memberBase,
        status: { $ne: UserStatus.Deleted },
      }),
      this.users.countDocuments({ ...memberBase, status: UserStatus.Active }),
      this.users.countDocuments({
        ...memberBase,
        status: UserStatus.PendingVerification,
      }),
      this.users.countDocuments({
        ...memberBase,
        status: UserStatus.Suspended,
      }),
      this.businessProfiles.countDocuments({}),
      this.businessProfiles.countDocuments({
        verificationStatus: BusinessVerificationStatus.Verified,
      }),
      this.businessProfiles.countDocuments({
        verificationStatus: BusinessVerificationStatus.Pending,
      }),
      this.users.aggregate<{ _id: string; count: number }>([
        {
          $match: {
            ...memberBase,
            status: { $ne: UserStatus.Deleted },
            createdAt: { $gte: start, $lte: now },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt',
                timezone: 'UTC',
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const registrationsByDate = new Map(
      registrations.map((item) => [item._id, item.count]),
    );
    const memberRegistrations = Array.from({ length: days }, (_, index) => {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + index);
      const key = date.toISOString().slice(0, 10);
      return { date: key, count: registrationsByDate.get(key) ?? 0 };
    });

    return {
      generatedAt: now.toISOString(),
      memberStats: {
        total: totalMembers,
        active: activeMembers,
        pendingVerification: pendingMembers,
        suspended: suspendedMembers,
      },
      businessStats: {
        total: businesses,
        pending: pendingBusinesses,
        verified: verifiedBusinesses,
      },
      memberRegistrations,
    };
  }

  async listMembers(query: AdminMemberListQueryDto) {
    const conditions: QueryFilter<User>[] = [
      { role: UserRole.Member },
      { status: { $ne: UserStatus.Deleted } },
    ];
    if (query.status && query.status !== 'all') {
      conditions.push({ status: query.status as UserStatus });
    }

    const search = query.search?.trim();
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const profileIds = (await this.memberProfiles.distinct('userId', {
        displayName: regex,
      })) as Types.ObjectId[];
      conditions.push({
        $or: [{ email: regex }, { _id: { $in: profileIds } }],
      });
    }

    const totalFilter = { $and: [...conditions] };
    if (query.cursor) {
      const cursor = decodeCursor(query.cursor);
      conditions.push({
        $or: [
          { createdAt: { $lt: cursor.createdAt } },
          { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
        ],
      });
    }

    const filter = { $and: conditions };
    const limit = query.limit ?? 25;
    const [users, total] = await Promise.all([
      this.users
        .find(filter)
        .select('email status createdAt')
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1)
        .lean(),
      this.users.countDocuments({
        $and: totalFilter.$and,
      }),
    ]);

    const hasMore = users.length > limit;
    const pageUsers = hasMore ? users.slice(0, limit) : users;
    const userIds = pageUsers.map((user) => user._id);
    const [profiles, businesses] = await Promise.all([
      this.memberProfiles
        .find({ userId: { $in: userIds } })
        .select('userId displayName')
        .lean(),
      this.businessProfiles
        .find({ userId: { $in: userIds } })
        .select('userId')
        .lean(),
    ]);
    const profileById = new Map(
      profiles.map((profile) => [
        profile.userId.toString(),
        profile.displayName,
      ]),
    );
    const businessIds = new Set(
      businesses.map((business) => business.userId.toString()),
    );

    const items = pageUsers.map((user) => ({
      id: user._id.toString(),
      displayName: profileById.get(user._id.toString()) ?? '',
      maskedEmail: maskEmail(user.email),
      status: user.status,
      joinedAt: user.createdAt.toISOString(),
      hasBusinessProfile: businessIds.has(user._id.toString()),
    }));
    const last = pageUsers.at(-1);

    return {
      items,
      total,
      limit,
      hasMore,
      nextCursor:
        hasMore && last
          ? encodeCursor({ createdAt: last.createdAt, id: last._id })
          : null,
    };
  }

  async deleteMember(memberId: string, actorId: string) {
    if (!Types.ObjectId.isValid(memberId)) {
      throw new BadRequestException('Member ID is invalid');
    }
    if (!Types.ObjectId.isValid(actorId)) {
      throw new BadRequestException('Admin identity is invalid');
    }

    const targetId = new Types.ObjectId(memberId);
    const actorObjectId = new Types.ObjectId(actorId);
    const now = new Date();
    let photos: Types.ObjectId[] = [];
    const session = await this.connection.startSession();

    try {
      await session.withTransaction(async () => {
        const member = await this.users
          .findOne({
            _id: targetId,
            role: UserRole.Member,
            status: { $ne: UserStatus.Deleted },
          })
          .select('_id')
          .session(session)
          .lean();
        if (!member) throw new NotFoundException('Member was not found');

        const authoredPosts = await this.posts
          .find({ authorId: targetId })
          .select('_id image')
          .session(session)
          .lean();
        photos = authoredPosts.filter((p) => p.image?.width).map((p) => p._id);
        const postIds = authoredPosts.map((post) => post._id);

        const update = await this.users.updateOne(
          {
            _id: targetId,
            role: UserRole.Member,
            status: { $ne: UserStatus.Deleted },
          },
          {
            $set: {
              status: UserStatus.Deleted,
              deletedAt: now,
              deletedBy: actorObjectId,
              email: `deleted+${memberId}@deleted.invalid`,
            },
            $unset: {
              firstName: 1,
              lastName: 1,
              passwordHash: 1,
              phone: 1,
              addressLine1: 1,
              postalCode: 1,
              city: 1,
              state: 1,
              countryCode: 1,
              emailVerificationCodeHash: 1,
              emailVerificationExpiresAt: 1,
              emailVerificationAttempts: 1,
              passwordResetCodeHash: 1,
              passwordResetExpiresAt: 1,
              passwordResetAttempts: 1,
              termsAcceptedAt: 1,
              termsVersion: 1,
            },
          },
          { session },
        );
        if (update.modifiedCount !== 1) {
          throw new NotFoundException('Member was not found');
        }

        await this.sessions.deleteMany({ userId: targetId }, { session });
        await this.memberProfiles.deleteMany({ userId: targetId }, { session });
        await this.businessProfiles.deleteMany(
          { userId: targetId },
          { session },
        );
        await this.posts.updateMany(
          { authorId: targetId },
          {
            $set: { status: PostStatus.Deleted, deletedAt: now },
            $unset: { content: 1 },
          },
          { session },
        );
        await this.comments.updateMany(
          {
            $or: [
              { authorId: targetId },
              ...(postIds.length ? [{ postId: { $in: postIds } }] : []),
            ],
          },
          {
            $set: { status: PostStatus.Deleted, deletedAt: now },
            $unset: { content: 1 },
          },
          { session },
        );
        await this.reactions.deleteMany(
          {
            $or: [
              { userId: targetId },
              ...(postIds.length ? [{ postId: { $in: postIds } }] : []),
            ],
          },
          { session },
        );
        await this.connections.deleteMany(
          { $or: [{ memberAId: targetId }, { memberBId: targetId }] },
          { session },
        );
        await this.subscriptions.updateMany(
          {
            userId: targetId,
            status: {
              $in: [
                SubscriptionStatus.Active,
                SubscriptionStatus.PastDue,
                SubscriptionStatus.Grace,
              ],
            },
          },
          { $set: { status: SubscriptionStatus.Cancelled, cancelledAt: now } },
          { session },
        );
        await this.messages.deleteMany(
          { $or: [{ sender: targetId }, { recipient: targetId }] },
          { session },
        );
        await this.reviews.deleteMany(
          { $or: [{ author: targetId }, { subject: targetId }] },
          { session },
        );
        await this.follows.deleteMany(
          { $or: [{ owner: targetId }, { peer: targetId }] },
          { session },
        );
        await this.blocks.deleteMany(
          { $or: [{ owner: targetId }, { peer: targetId }] },
          { session },
        );
        await this.drafts.deleteMany({ owner: targetId }, { session });
        await this.connection
          .collection('pilot_deliveries')
          .deleteMany(
            { $or: [{ owner: targetId }, { viewer: targetId }] },
            { session },
          );
        await this.auditLogs.updateMany(
          { subjectId: targetId },
          { $unset: { reason: 1, subjectId: 1 } },
          { session },
        );
        for (const name of [
          'pilot_campaigns',
          'reputation_ledger',
          'notification_preferences',
          'deletion_requests',
          'device_tokens',
        ]) {
          await this.connection
            .collection(name)
            .deleteMany({ owner: targetId }, { session });
        }
        await this.connection
          .collection('saved_posts')
          .deleteMany(
            { $or: [{ userId: targetId }, { postId: { $in: postIds } }] },
            { session },
          );
        await this.reports.deleteMany({ reporter: targetId }, { session });
        await this.auditLogs.create(
          [
            {
              actorId: actorObjectId,
              targetId,
              action: AdminAuditAction.MemberDeleted,
            },
          ],
          { session },
        );
      });
    } finally {
      await session.endSession();
    }

    for (const id of photos) await removePhoto(id);
    return { id: memberId, deletedAt: now.toISOString() };
  }
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  if (!domain) return '••••••';
  return `${local.slice(0, 1)}•••@${domain}`;
}

function encodeCursor(cursor: MemberCursor): string {
  return Buffer.from(
    JSON.stringify({
      createdAt: cursor.createdAt.toISOString(),
      id: cursor.id.toString(),
    }),
  ).toString('base64url');
}

function decodeCursor(encoded: string): MemberCursor {
  try {
    const decoded = Buffer.from(encoded, 'base64url');
    if (decoded.toString('base64url') !== encoded) throw new Error();
    const value = JSON.parse(decoded.toString('utf8')) as {
      createdAt?: unknown;
      id?: unknown;
    };
    if (
      typeof value.createdAt !== 'string' ||
      typeof value.id !== 'string' ||
      !Types.ObjectId.isValid(value.id)
    ) {
      throw new Error();
    }
    const createdAt = new Date(value.createdAt);
    if (
      !Number.isFinite(createdAt.getTime()) ||
      createdAt.toISOString() !== value.createdAt
    )
      throw new Error();
    return { createdAt, id: new Types.ObjectId(value.id) };
  } catch {
    throw new BadRequestException('Member cursor is invalid');
  }
}
