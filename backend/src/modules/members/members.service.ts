import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Block } from '../community/community.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { normalizeBusinessLogo } from './business-logo';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import { ReferralCredit } from '../commerce/referral-credit.schema';
import { MembershipService } from '../membership/membership.service';
import type {
  CreateBusinessProfileDto,
  UpdateBusinessProfileDto,
} from './dto/business-profile.dto';
import type {
  CreateMemberProfileDto,
  UpdateMemberProfileDto,
} from './dto/member-profile.dto';
import {
  BusinessProfile,
  BusinessProfileVisibility,
  BusinessVerificationStatus,
} from './schemas/business-profile.schema';
import {
  MemberProfile,
  MemberProfileVisibility,
} from './schemas/member-profile.schema';

type MemberProfileSelf = {
  userId: string;
  fullName: string;
  displayName: string;
  headline: string;
  bio: string;
  city: string;
  state: string;
  countryCode: string;
  phone: string;
  addressLine1: string;
  postalCode: string;
  visibility: MemberProfileVisibility;
  locationVisibility: string;
  createdAt: Date;
  updatedAt: Date;
};

type MemberProfileView = Pick<
  MemberProfileSelf,
  'userId' | 'displayName' | 'headline' | 'bio' | 'createdAt' | 'updatedAt'
> & { city?: string; state?: string; countryCode?: string; membershipBadge: 'premium' | null };

type BusinessProfileSelf = {
  userId: string;
  publicBusinessId: string | null;
  businessName: string;
  businessType: string;
  industry: string;
  category: string;
  description: string;
  website: string;
  productsAndServices: string[];
  city: string;
  state: string;
  countryCode: string;
  contactEmail: string;
  contactPhone: string;
  gstin: string;
  visibility: string;
  contactVisibility: string;
  verificationStatus: string;
  addressLine1: string;
  postalCode: string;
  logoFileName: string;
  createdAt: Date;
  updatedAt: Date;
};

type BusinessProfileView = Pick<
  BusinessProfileSelf,
  | 'userId'
  | 'businessName'
  | 'businessType'
  | 'industry'
  | 'category'
  | 'description'
  | 'website'
  | 'productsAndServices'
  | 'city'
  | 'state'
  | 'countryCode'
  | 'verificationStatus'
  | 'createdAt'
  | 'updatedAt'
> & { contactEmail?: string; contactPhone?: string; publicBusinessId?: string };

export type PublicBusinessCard = {
  id: string;
  businessName: string;
  businessType: string;
  industry: string;
  category: string;
  description: string;
  website: string;
  productsAndServices: string[];
  city: string;
  state: string;
  countryCode: string;
  logoUrl: string;
  reviewed: boolean;
  contactEmail?: string;
  contactPhone?: string;
};

export type PublicBusinessFilters = {
  q?: string;
  city?: string;
  state?: string;
  industry?: string;
  category?: string;
  before?: string;
  limit: number;
};

@Injectable()
export class MembersService {
  constructor(
    @InjectModel(MemberProfile.name)
    private readonly memberProfiles: Model<MemberProfile>,
    @InjectModel(BusinessProfile.name)
    private readonly businessProfiles: Model<BusinessProfile>,
    @InjectModel(User.name)
    private readonly users: Model<User>,
    @InjectModel(ReferralCredit.name)
    private readonly referralCredits: Model<ReferralCredit>,
    @InjectModel('MemberBlock') private readonly blocks: Model<Block>,
    @Inject(MembershipService) private readonly membership: MembershipService,
  ) {}

  async getReferralDashboard(userId: string) {
    const ownerId = this.toObjectId(userId);
    let owner = await this.users
      .findOne({
        _id: ownerId,
        role: UserRole.Member,
        status: UserStatus.Active,
      })
      .select('+referralCode');
    if (!owner) throw new NotFoundException('Member account unavailable');

    for (let attempt = 0; !owner.referralCode && attempt < 3; attempt++) {
      const candidate = randomBytes(10).toString('hex').toUpperCase();
      try {
        await this.users.updateOne(
          { _id: ownerId, referralCode: { $exists: false } },
          { $set: { referralCode: candidate } },
        );
      } catch (error) {
        if (!this.isDuplicateKey(error)) throw error;
      }
      owner = await this.users
        .findOne({
          _id: ownerId,
          role: UserRole.Member,
          status: UserStatus.Active,
        })
        .select('+referralCode');
      if (!owner) throw new NotFoundException('Member account unavailable');
    }
    if (!owner.referralCode)
      throw new ConflictException('Referral link could not be created');

    const verifiedRegistrations = await this.users.countDocuments({
      referredBy: ownerId,
      role: UserRole.Member,
      status: UserStatus.Active,
    });
    const now = new Date();
    const [paidReferrals, pendingCredits, availableCredits, redeemedCredits] = await Promise.all([
      this.referralCredits.countDocuments({ referrerId: ownerId, status: { $ne: 'revoked' } }),
      this.referralCredits.countDocuments({ referrerId: ownerId, status: 'pending', eligibleAt: { $gt: now } }),
      this.referralCredits.countDocuments({ referrerId: ownerId, status: 'pending', eligibleAt: { $lte: now } }),
      this.referralCredits.countDocuments({ referrerId: ownerId, status: 'redeemed' }),
    ]);
    return {
      referralCode: owner.referralCode,
      verifiedRegistrations,
      rewards: {
        available: true,
        status: 'active' as const,
        creditPerReferralMinor: 10000,
        paidReferrals,
        pendingCredits,
        availableCredits,
        availableMinor: availableCredits * 10000,
        redeemedCredits,
      },
    };
  }

  async listPublicBusinesses(filters: PublicBusinessFilters) {
    const match: Record<string, unknown> = {
      visibility: BusinessProfileVisibility.Public,
    };
    if (filters.before)
      match._id = { $lt: new Types.ObjectId(filters.before) };
    for (const field of ['city', 'state', 'industry'] as const) {
      const value = filters[field]?.trim();
      if (value) match[field] = { $regex: this.escapeRegex(value), $options: 'i' };
    }
    if (filters.q?.trim())
      match.businessName = {
        $regex: this.escapeRegex(filters.q.trim()),
        $options: 'i',
      };
    if (filters.category?.trim())
      match.category = {
        $regex: this.escapeRegex(filters.category.trim()),
        $options: 'i',
      };

    const rows = await this.businessProfiles.aggregate<PublicBusinessCard>([
      { $match: match },
      { $sort: { _id: -1 } },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'owner',
        },
      },
      { $unwind: '$owner' },
      {
        $match: {
          'owner.role': UserRole.Member,
          'owner.status': UserStatus.Active,
        },
      },
      { $limit: filters.limit + 1 },
      {
        $project: {
          _id: 0,
          id: { $toString: '$_id' },
          businessName: 1,
          businessType: 1,
          industry: 1,
          category: 1,
          website: 1,
          productsAndServices: { $ifNull: ['$productsAndServices', []] },
          description: { $ifNull: ['$description', ''] },
          city: 1,
          state: 1,
          countryCode: 1,
          logoUrl: {
            $concat: ['/api/v1/businesses/', { $toString: '$_id' }, '/logo'],
          },
          reviewed: {
            $eq: ['$verificationStatus', BusinessVerificationStatus.Verified],
          },
          contactEmail: {
            $cond: [
              { $eq: ['$contactVisibility', 'public'] },
              '$contactEmail',
              '$$REMOVE',
            ],
          },
          contactPhone: {
            $cond: [
              { $eq: ['$contactVisibility', 'public'] },
              '$contactPhone',
              '$$REMOVE',
            ],
          },
        },
      },
    ]);
    const hasMore = rows.length > filters.limit;
    const items = rows.slice(0, filters.limit);
    return {
      items,
      nextCursor: hasMore ? items.at(-1)?.id ?? null : null,
    };
  }

  async getPublicBusiness(businessId: string): Promise<PublicBusinessCard> {
    if (!Types.ObjectId.isValid(businessId))
      throw new NotFoundException('Business not found');
    const profile = await this.businessProfiles
      .findOne({
        _id: new Types.ObjectId(businessId),
        visibility: BusinessProfileVisibility.Public,
      })
      .select('+contactEmail +contactPhone');
    if (!profile) throw new NotFoundException('Business not found');
    const activeOwner = await this.users.exists({
      _id: profile.userId,
      role: UserRole.Member,
      status: UserStatus.Active,
    });
    if (!activeOwner) throw new NotFoundException('Business not found');
    const view: PublicBusinessCard = {
      id: profile._id.toString(),
      businessName: profile.businessName,
      businessType: profile.businessType,
      industry: profile.industry,
      category: profile.category,
      description: profile.description || '',
      website: profile.website,
      productsAndServices: profile.productsAndServices || [],
      city: profile.city,
      state: profile.state,
      countryCode: profile.countryCode,
      logoUrl: `/api/v1/businesses/${profile._id.toString()}/logo`,
      reviewed:
        profile.verificationStatus === BusinessVerificationStatus.Verified,
    };
    if (profile.contactVisibility === 'public') {
      if (profile.contactEmail) view.contactEmail = profile.contactEmail;
      if (profile.contactPhone) view.contactPhone = profile.contactPhone;
    }
    return view;
  }

  async getPublicBusinessLogo(businessId: string) {
    const publicProfile = await this.getPublicBusiness(businessId);
    const profile = await this.businessProfiles
      .findOne({
        _id: new Types.ObjectId(publicProfile.id),
        visibility: BusinessProfileVisibility.Public,
      })
      .select('+logoFileName');
    return this.readBusinessLogo(profile?.logoFileName ?? '');
  }

  async getOwnBusinessLogo(userId: string) {
    const profile = await this.businessProfiles
      .findOne({ userId: this.toObjectId(userId) })
      .select('+logoFileName');
    return this.readBusinessLogo(profile?.logoFileName ?? '');
  }

  async getPeerBusinessLogo(viewerId: string, userId: string) {
    await this.checkPeer(viewerId, userId);
    await this.getBusinessProfile(userId);
    const profile = await this.businessProfiles
      .findOne({ userId: this.toObjectId(userId) })
      .select('logoFileName');
    return this.readBusinessLogo(profile?.logoFileName ?? '');
  }

  private async readBusinessLogo(fileName: string) {
    if (!/^[a-f0-9-]{36}\.(png|jpg|webp)$/i.test(fileName))
      throw new NotFoundException('Business logo not found');
    try {
      const source = await readFile(
        join(process.cwd(), 'uploads', 'business-logos', fileName),
      );
      const buffer = await sharp(source, { limitInputPixels: 20_000_000 })
        .rotate()
        .resize({ width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer();
      return { buffer, mimeType: 'image/webp' };
    } catch {
      throw new NotFoundException('Business logo not found');
    }
  }

  async checkPeer(viewer: string, peer: string) {
    const me = this.toObjectId(viewer),
      other = this.toObjectId(peer);
    if (
      await this.blocks?.exists({
        $or: [
          { owner: me, peer: other },
          { owner: other, peer: me },
        ],
      })
    )
      throw new NotFoundException('Member profile not found');
  }

  async exportProfile(userId: string) {
    const [account, profile, business] = await Promise.all([
      this.users
        .findOne({
          _id: this.toObjectId(userId),
          role: UserRole.Member,
          status: UserStatus.Active,
        })
        .select(
          'email createdAt +firstName +lastName +phone +addressLine1 +city +state +postalCode +countryCode +termsAcceptedAt +termsVersion',
        )
        .lean(),
      this.getOwnMemberProfile(userId),
      this.getOwnBusinessProfile(userId),
    ]);
    if (!account) throw new NotFoundException('Account unavailable');
    return {
      exportedAt: new Date(),
      account: {
        email: account.email,
        firstName: account.firstName,
        lastName: account.lastName,
        phone: account.phone,
        addressLine1: account.addressLine1,
        city: account.city,
        state: account.state,
        countryCode: account.countryCode,
        postalCode: account.postalCode,
        termsVersion: account.termsVersion,
        termsAcceptedAt: account.termsAcceptedAt,
        createdAt: account.createdAt,
      },
      profile,
      business: business ? { ...business, logoFileName: undefined } : null,
    };
  }

  async getOwnMemberProfile(userId: string): Promise<MemberProfileSelf | null> {
    const profile = await this.memberProfiles
      .findOne({ userId: this.toObjectId(userId) })
      .select('+fullName +phone +addressLine1 +postalCode');
    return profile ? this.toMemberProfileSelf(profile) : null;
  }

  async createMemberProfile(
    userId: string,
    input: CreateMemberProfileDto,
  ): Promise<MemberProfileSelf> {
    try {
      const profile = await this.memberProfiles.create({
        ...input,
        displayName: input.displayName ?? input.fullName.slice(0, 60),
        userId: this.toObjectId(userId),
      });
      return this.toMemberProfileSelf(profile);
    } catch (error) {
      if (this.isDuplicateKey(error)) {
        throw new ConflictException('A member profile already exists');
      }
      throw error;
    }
  }

  async updateMemberProfile(
    userId: string,
    input: UpdateMemberProfileDto,
  ): Promise<MemberProfileSelf> {
    const update = { ...input };
    const profile = await this.memberProfiles
      .findOneAndUpdate(
        { userId: this.toObjectId(userId) },
        { $set: update },
        { returnDocument: 'after', runValidators: true },
      )
      .select('+fullName +phone +addressLine1 +postalCode');
    if (!profile) throw new NotFoundException('Create a member profile first');
    return this.toMemberProfileSelf(profile);
  }

  async getMemberProfile(userId: string): Promise<MemberProfileView> {
    const ownerId = this.toObjectId(userId);
    const [owner, profile] = await Promise.all([
      this.users.exists({
        _id: ownerId,
        role: UserRole.Member,
        status: UserStatus.Active,
      }),
      this.memberProfiles.findOne({ userId: ownerId }),
    ]);
    if (
      !owner ||
      !profile ||
      profile.visibility === MemberProfileVisibility.Private
    ) {
      throw new NotFoundException('Member profile not found');
    }

    const view: MemberProfileView = {
      userId: profile.userId.toString(),
      displayName: profile.displayName,
      headline: profile.headline,
      bio: profile.bio,
      membershipBadge: null,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
    if (profile.locationVisibility === 'members') {
      view.city = profile.city;
      view.state = profile.state;
      view.countryCode = profile.countryCode;
    }
    const current = await this.membership.getCurrentMembership(userId);
    view.membershipBadge = current.tier === 'premium' ? 'premium' : null;
    return view;
  }

  async getOwnBusinessProfile(
    userId: string,
  ): Promise<BusinessProfileSelf | null> {
    const profile = await this.businessProfiles
      .findOne({ userId: this.toObjectId(userId) })
      .select('+contactEmail +contactPhone +gstin +addressLine1 +postalCode');
    return profile ? this.toBusinessProfileSelf(profile) : null;
  }

  async createBusinessProfile(
    userId: string,
    input: CreateBusinessProfileDto,
    file: { buffer: Buffer; mimetype: string },
  ): Promise<BusinessProfileSelf> {
    const ownerId = this.toObjectId(userId);
    const normalizedLogo = await normalizeBusinessLogo(file);

    let memberProfile = await this.memberProfiles
      .findOne({ userId: ownerId })
      .select('+fullName +phone +addressLine1 +postalCode');
    if (!memberProfile) {
      const signup = await this.users
        .findOne({
          _id: ownerId,
          role: UserRole.Member,
          status: UserStatus.Active,
        })
        .select(
          '+firstName +lastName +phone +addressLine1 +postalCode +city +state +countryCode',
        );
      if (!signup?.firstName || !signup.lastName)
        throw new ConflictException(
          'Member details are unavailable; contact support',
        );
      try {
        memberProfile = await this.memberProfiles.create({
          userId: ownerId,
          fullName: `${signup.firstName} ${signup.lastName}`,
          displayName: `${signup.firstName} ${signup.lastName}`.slice(0, 60),
          phone: signup.phone,
          addressLine1: signup.addressLine1,
          postalCode: signup.postalCode,
          city: signup.city,
          state: signup.state,
          countryCode: signup.countryCode,
        });
      } catch (error) {
        if (!this.isDuplicateKey(error)) throw error;
        memberProfile = await this.memberProfiles
          .findOne({ userId: ownerId })
          .select('+fullName +phone +addressLine1 +postalCode');
      }
    }
    if (!memberProfile)
      throw new ConflictException(
        'Create a member profile before adding a business profile',
      );

    const logoFileName = `${randomUUID()}.webp`;
    const logoDirectory = join(process.cwd(), 'uploads', 'business-logos');
    await mkdir(logoDirectory, { recursive: true });
    const logoPath = join(logoDirectory, logoFileName);
    await writeFile(logoPath, normalizedLogo, { flag: 'wx', mode: 0o600 });
    try {
      const profile = await this.businessProfiles.create({
        ...input,
        userId: ownerId,
        logoFileName,
      });
      await this.users
        .updateOne(
          { _id: ownerId },
          {
            $unset: {
              firstName: '',
              lastName: '',
              phone: '',
              addressLine1: '',
              postalCode: '',
              city: '',
              state: '',
              countryCode: '',
            },
          },
        )
        .catch(() => undefined);
      return this.toBusinessProfileSelf(profile);
    } catch (error) {
      await unlink(logoPath).catch(() => undefined);
      if (this.isDuplicateKey(error)) {
        throw new ConflictException('A business profile already exists');
      }
      throw error;
    }
  }

  async updateBusinessProfile(
    userId: string,
    input: UpdateBusinessProfileDto,
  ): Promise<BusinessProfileSelf> {
    const current = await this.businessProfiles
      .findOne({ userId: this.toObjectId(userId) })
      .select('+contactEmail +contactPhone +gstin');
    if (!current)
      throw new NotFoundException('Create a business profile first');
    const changes = Object.entries(input).filter(
      ([, value]) => value !== undefined,
    );
    current.set(Object.fromEntries(changes));
    const modified = changes.filter(([key]) => current.isModified(key));
    if (!modified.length) return this.toBusinessProfileSelf(current);
    const material = modified.some(
      ([key]) => !['visibility', 'contactVisibility'].includes(key),
    );
    const reset =
      material &&
      current.verificationStatus !== BusinessVerificationStatus.NotSubmitted;
    const profile = await this.businessProfiles
      .findOneAndUpdate(
        {
          _id: current._id,
          updatedAt: current.updatedAt,
          reviewId: current.reviewId ?? null,
          verificationStatus: current.verificationStatus,
        },
        {
          $set: {
            ...Object.fromEntries(modified),
            ...(reset
              ? { verificationStatus: BusinessVerificationStatus.NotSubmitted }
              : {}),
          },
          ...(reset
            ? { $unset: { reviewId: 1, reviewReason: 1, reviewSubmittedAt: 1 } }
            : {}),
        },
        { returnDocument: 'after', runValidators: true },
      )
      .select('+contactEmail +contactPhone +gstin');
    if (!profile)
      throw new ConflictException(
        'Business profile changed. Refresh and retry.',
      );
    return this.toBusinessProfileSelf(profile);
  }

  async getBusinessProfile(userId: string): Promise<BusinessProfileView> {
    const ownerId = this.toObjectId(userId);
    const [owner, memberProfile, businessProfile] = await Promise.all([
      this.users.exists({
        _id: ownerId,
        role: UserRole.Member,
        status: UserStatus.Active,
      }),
      this.memberProfiles.findOne({ userId: ownerId }),
      this.businessProfiles
        .findOne({ userId: ownerId })
        .select('+contactEmail +contactPhone'),
    ]);
    if (
      !owner ||
      !memberProfile ||
      memberProfile.visibility === MemberProfileVisibility.Private ||
      !businessProfile ||
      businessProfile.visibility === BusinessProfileVisibility.Private
    ) {
      throw new NotFoundException('Business profile not found');
    }

    const view: BusinessProfileView = {
      userId: businessProfile.userId.toString(),
      ...(businessProfile.visibility === BusinessProfileVisibility.Public
        ? { publicBusinessId: businessProfile._id.toString() }
        : {}),
      businessName: businessProfile.businessName,
      businessType: businessProfile.businessType,
      industry: businessProfile.industry,
      category: businessProfile.category,
      description: businessProfile.description,
      website: businessProfile.website,
      productsAndServices: businessProfile.productsAndServices,
      city: businessProfile.city,
      state: businessProfile.state,
      countryCode: businessProfile.countryCode,
      verificationStatus: businessProfile.verificationStatus,
      createdAt: businessProfile.createdAt,
      updatedAt: businessProfile.updatedAt,
    };
    if (
      businessProfile.contactVisibility === 'members' ||
      businessProfile.contactVisibility === 'public'
    ) {
      if (businessProfile.contactEmail)
        view.contactEmail = businessProfile.contactEmail;
      if (businessProfile.contactPhone)
        view.contactPhone = businessProfile.contactPhone;
    }
    return view;
  }

  private toMemberProfileSelf(profile: MemberProfile): MemberProfileSelf {
    return {
      userId: profile.userId.toString(),
      fullName: profile.fullName,
      displayName: profile.displayName,
      headline: profile.headline,
      bio: profile.bio,
      city: profile.city,
      state: profile.state,
      countryCode: profile.countryCode,
      phone: profile.phone,
      addressLine1: profile.addressLine1,
      postalCode: profile.postalCode,
      visibility: profile.visibility,
      locationVisibility: profile.locationVisibility,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }

  private toBusinessProfileSelf(
    profile: BusinessProfile & { _id: Types.ObjectId },
  ): BusinessProfileSelf {
    return {
      userId: profile.userId.toString(),
      publicBusinessId: profile.visibility === BusinessProfileVisibility.Public
        ? profile._id.toString()
        : null,
      businessName: profile.businessName,
      businessType: profile.businessType,
      industry: profile.industry,
      category: profile.category,
      description: profile.description,
      website: profile.website,
      productsAndServices: profile.productsAndServices,
      city: profile.city,
      state: profile.state,
      countryCode: profile.countryCode,
      addressLine1: profile.addressLine1,
      postalCode: profile.postalCode,
      contactEmail: profile.contactEmail,
      contactPhone: profile.contactPhone,
      gstin: profile.gstin,
      visibility: profile.visibility,
      contactVisibility: profile.contactVisibility,
      verificationStatus: profile.verificationStatus,
      logoFileName: profile.logoFileName,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }

  private toObjectId(value: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(value))
      throw new NotFoundException('Member not found');
    return new Types.ObjectId(value);
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private isDuplicateKey(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }
}
