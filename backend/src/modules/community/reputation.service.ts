import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { Connection, Model, Types } from 'mongoose';
import { UserRole, UserStatus } from '../identity/schemas/user.schema';
import { MemberProfile } from '../members/schemas/member-profile.schema';
import {
  BusinessProfile,
  BusinessVerificationStatus,
} from '../members/schemas/business-profile.schema';
import type { Review } from './community.schema';
import type { Ledger } from './policy.schema';
import { oid, older, page } from './community.service';
import type { PageDto } from './community.dto';
import { reputationRules, score } from './reputation';
import type { Ratings } from './reputation';

@Injectable()
export class ReputationService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    @InjectModel('ReputationEntry') private readonly ledger: Model<Ledger>,
    @InjectModel('PeerReview') private readonly reviews: Model<Review>,
    @InjectModel(MemberProfile.name)
    private readonly profiles: Model<MemberProfile>,
    @InjectModel(BusinessProfile.name)
    private readonly businesses: Model<BusinessProfile>,
  ) {}

  // One row per observed change in component balances. Never increment on a client event.
  private reconcile(owner: Types.ObjectId) {
    return this.db.transaction(async (session) => {
      const previous = await this.ledger
        .findOne({ owner })
        .sort({ revision: -1 })
        .session(session);
      const profile = await this.profiles
        .findOne({ userId: owner })
        .select('displayName headline bio')
        .session(session);
      const verified = await this.businesses
        .exists({
          userId: owner,
          verificationStatus: BusinessVerificationStatus.Verified,
          reviewId: { $ne: null },
        })
        .session(session);
      const [ratings] = await this.reviews
        .aggregate<Ratings>([
          {
            $match: {
              subject: owner,
              author: { $ne: owner },
              removedAt: null,
              staffAuthored: { $ne: true },
            },
          },
          {
            $lookup: {
              from: 'users',
              localField: 'author',
              foreignField: '_id',
              pipeline: [
                {
                  $match: { status: UserStatus.Active, role: UserRole.Member },
                },
                { $project: { _id: 1 } },
              ],
              as: 'active',
            },
          },
          { $match: { 'active.0': { $exists: true } } },
          {
            $group: {
              _id: null,
              count: { $sum: 1 },
              average: { $avg: '$rating' },
              positive: {
                $sum: {
                  $cond: [
                    { $gte: ['$rating', reputationRules.positiveRating] },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ])
        .session(session);
      const { badges, ...current } = score(
        Boolean(profile?.displayName && profile.headline && profile.bio),
        Boolean(verified),
        ratings ?? { average: 0, count: 0, positive: 0 },
      );
      if (
        !previous ||
        previous.version !== current.version ||
        previous.profile !== current.profile ||
        previous.verification !== current.verification ||
        previous.reviews !== current.reviews
      ) {
        await this.ledger.create(
          [
            {
              ...current,
              owner,
              revision: (previous?.revision ?? 0) + 1,
              delta: current.total - (previous?.total ?? 0),
            },
          ],
          { session },
        );
      }
      return { ...current, badges };
    });
  }

  async current(user: string) {
    const owner = oid(user);
    try {
      return await this.reconcile(owner);
    } catch (error) {
      // Concurrent first read or two devices observing the same revision.
      if ((error as { code?: number }).code !== 11000) throw error;
      return this.reconcile(owner);
    }
  }

  async history(user: string, q: PageDto) {
    const current = await this.current(user);
    const rows = await this.ledger
      .find({ owner: oid(user), ...older(q) })
      .sort({ _id: -1 })
      .limit(q.limit + 1);
    return {
      current,
      rules: reputationRules,
      ...page(rows, q.limit, (row) => ({
        id: String(row._id),
        revision: row.revision,
        version: row.version,
        delta: row.delta,
        total: row.total,
        profile: row.profile,
        verification: row.verification,
        reviews: row.reviews,
        createdAt: row.createdAt,
      })),
    };
  }
}
