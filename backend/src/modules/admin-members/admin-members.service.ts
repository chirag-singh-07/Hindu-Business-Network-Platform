import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Types } from 'mongoose';
import type { Model, QueryFilter } from 'mongoose';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import { BusinessProfile } from '../members/schemas/business-profile.schema';
import { MemberProfile } from '../members/schemas/member-profile.schema';
import type { ListAdminMembersDto } from './dto/list-admin-members.dto';

type AdminMemberRecord = {
  _id: Types.ObjectId;
  email: string;
  firstName?: string;
  lastName?: string;
  status: UserStatus;
  createdAt: Date;
};

function maskEmail(email: string): string {
  const separator = email.lastIndexOf('@');
  if (separator < 1) return 'Hidden email';
  const local = email.slice(0, separator);
  const visible = local.slice(0, 1);
  return `${visible}${'*'.repeat(Math.max(2, Math.min(local.length - 1, 6)))}${email.slice(separator)}`;
}

@Injectable()
export class AdminMembersService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(MemberProfile.name)
    private readonly memberProfiles: Model<MemberProfile>,
    @InjectModel(BusinessProfile.name)
    private readonly businessProfiles: Model<BusinessProfile>,
  ) {}

  async list(input: ListAdminMembersDto) {
    const page = input.page ?? 1;
    const limit = input.limit ?? 10;
    const baseFilter: QueryFilter<User> = {
      role: UserRole.Member,
      status: { $ne: UserStatus.Deleted },
    };
    const filter: QueryFilter<User> = { ...baseFilter };

    if (input.status && input.status !== 'all')
      filter.status = input.status as UserStatus;
    const query = input.q?.trim().slice(0, 254);
    if (query) {
      const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const match = new RegExp(escaped, 'i');
      filter.$or = [
        { email: match },
        { firstName: match },
        { lastName: match },
        {
          _id: {
            $in: await this.memberProfiles.distinct('userId', {
              displayName: match,
            }),
          },
        },
      ];
    }

    const skip = (page - 1) * limit;
    const [records, total, active, pending, suspended] = await Promise.all([
      this.users
        .find(filter)
        .select('_id email firstName lastName status createdAt')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean<AdminMemberRecord[]>(),
      this.users.countDocuments(filter),
      this.users.countDocuments({ ...baseFilter, status: UserStatus.Active }),
      this.users.countDocuments({
        ...baseFilter,
        status: UserStatus.PendingVerification,
      }),
      this.users.countDocuments({
        ...baseFilter,
        status: UserStatus.Suspended,
      }),
    ]);

    const ids = records.map((record) => record._id);
    const [profiles, businesses] = ids.length
      ? await Promise.all([
          this.memberProfiles
            .find({ userId: { $in: ids } })
            .select('userId displayName')
            .lean(),
          this.businessProfiles
            .find({ userId: { $in: ids } })
            .select('userId businessName verificationStatus')
            .lean(),
        ])
      : [[], []];

    const profileByUser = new Map(
      profiles.map((profile) => [String(profile.userId), profile]),
    );
    const businessByUser = new Map(
      businesses.map((business) => [String(business.userId), business]),
    );

    return {
      items: records.map((record) => {
        const id = String(record._id);
        const profile = profileByUser.get(id);
        const business = businessByUser.get(id);
        const accountName = [record.firstName, record.lastName]
          .filter(Boolean)
          .join(' ')
          .trim();
        return {
          id,
          email: maskEmail(record.email),
          displayName: accountName || profile?.displayName || 'HBN member',
          status: record.status,
          joinedAt: record.createdAt,
          businessName: business?.businessName ?? null,
          verificationStatus: business?.verificationStatus ?? null,
        };
      }),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      summary: {
        total: active + pending + suspended,
        active,
        pending,
        suspended,
      },
    };
  }
}
