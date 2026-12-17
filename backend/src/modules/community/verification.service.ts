import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { Connection, Model } from 'mongoose';
import {
  BusinessProfile,
  BusinessVerificationStatus as Status,
} from '../members/schemas/business-profile.schema';
import {
  AdminAuditLog,
  AdminAuditAction,
} from '../admin/schemas/admin-audit-log.schema';
import { oid, older, page } from './community.service';
import type {
  VerificationDecisionDto,
  VerificationListDto,
} from './policy.dto';

function outcome(row: BusinessProfile) {
  return {
    status: row.verificationStatus,
    submittedAt: row.reviewSubmittedAt ?? null,
    reason: row.reviewReason ?? null,
  };
}
@Injectable()
export class VerificationService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    @InjectModel(BusinessProfile.name)
    private readonly businesses: Model<BusinessProfile>,
    @InjectModel(AdminAuditLog.name)
    private readonly audit: Model<AdminAuditLog>,
  ) {}

  async status(user: string) {
    const row = await this.businesses
      .findOne({ userId: oid(user) })
      .select('+reviewReason');
    if (!row) throw new NotFoundException('Create a business profile first');
    return outcome(row);
  }

  async submit(user: string) {
    const row = await this.businesses.findOneAndUpdate(
      {
        userId: oid(user),
        verificationStatus: { $in: [Status.NotSubmitted, Status.Rejected] },
      },
      {
        $set: {
          verificationStatus: Status.Pending,
          reviewId: new Types.ObjectId(),
          reviewSubmittedAt: new Date(),
        },
        $unset: { reviewReason: 1 },
      },
      { returnDocument: 'after', runValidators: true },
    );
    if (!row)
      throw new ConflictException(
        'An unsubmitted or rejected business profile is required',
      );
    return outcome(row);
  }

  async queue(q: VerificationListDto) {
    const rows = await this.businesses
      .find({
        verificationStatus: q.status,
        reviewId: { $ne: null },
        ...older(q),
      })
      .select('+reviewReason')
      .sort({ _id: -1 })
      .limit(q.limit + 1);
    return page(rows, q.limit, (row) => ({
      ...outcome(row),
      reviewId: String(row.reviewId),
      businessName: row.businessName,
      businessType: row.businessType,
      industry: row.industry,
      category: row.category,
      description: row.description,
      website: row.website,
      productsAndServices: row.productsAndServices,
      city: row.city,
      state: row.state,
      countryCode: row.countryCode,
    }));
  }

  async decide(actor: string, id: string, input: VerificationDecisionDto) {
    const reviewId = oid(id);
    const approve = input.action === 'approve';
    const revoke = input.action === 'revoke';
    const reason = input.reason.trim();
    return this.db.transaction(async (session) => {
      const row = await this.businesses
        .findOneAndUpdate(
          {
            reviewId,
            verificationStatus: revoke ? Status.Verified : Status.Pending,
          },
          {
            $set: {
              verificationStatus: approve ? Status.Verified : Status.Rejected,
              reviewReason: reason,
            },
          },
          { returnDocument: 'after', session, runValidators: true },
        )
        .select('+reviewReason');
      if (!row)
        throw new ConflictException(
          'Review is stale or unavailable. Refresh the queue.',
        );
      await this.audit.create(
        [
          {
            actorId: oid(actor),
            targetId: reviewId,
            subjectId: row.userId,
            reason,
            action: approve
              ? AdminAuditAction.ProfileApproved
              : revoke
                ? AdminAuditAction.ProfileRevoked
                : AdminAuditAction.ProfileRejected,
          },
        ],
        { session },
      );
      return outcome(row);
    });
  }
}
