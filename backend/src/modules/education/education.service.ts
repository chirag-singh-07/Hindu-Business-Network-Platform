import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Types, type Connection as MongoConnection, type Model } from 'mongoose';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import type { AdminEducationPageDto, CreateEducationDto, ReviewEducationDto } from './education.dto';
import { EducationSubmission, type EducationStatus } from './education.schema';
import { MemberNotice } from '../community/member-notice.schema';

function oid(value: string) {
  if (!/^[a-fA-F0-9]{24}$/.test(value)) throw new BadRequestException('Invalid identifier');
  return new Types.ObjectId(value);
}

@Injectable()
export class EducationService {
  constructor(
    @InjectModel(EducationSubmission.name) private readonly entries: Model<EducationSubmission>,
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(MemberNotice.name) private readonly notices: Model<MemberNotice>,
    @InjectConnection() private readonly db: MongoConnection,
  ) {}
  private view(row: EducationSubmission, staff = false) {
    return { id: String(row._id), ...(staff ? { memberId: String(row.ownerId) } : {}),
      title: row.title, courseDate: row.courseDate, hours: row.hours,
      proofUrl: row.proofUrl ?? null, status: row.status,
      reviewReason: row.reviewReason ?? null, reviewedAt: row.reviewedAt ?? null,
      createdAt: row.createdAt };
  }
  async submit(memberId: string, dto: CreateEducationDto) {
    const ownerId = oid(memberId);
    if (!await this.users.exists({ _id: ownerId, role: UserRole.Member, status: UserStatus.Active }))
      throw new NotFoundException('Member unavailable');
    const courseDate = new Date(`${dto.courseDate}T00:00:00.000Z`);
    const minDate = new Date(); minDate.setUTCFullYear(minDate.getUTCFullYear() - 2);
    if (!Number.isFinite(courseDate.getTime()) || courseDate.toISOString().slice(0, 10) !== dto.courseDate ||
      courseDate.getTime() > Date.now() + 330 * 60_000 || courseDate < minDate)
      throw new BadRequestException('Course date must be within the past two years');
    const existing = await this.entries.findOne({ ownerId, clientId: dto.clientId });
    if (existing) {
      if (existing.title !== dto.title || existing.courseDate.getTime() !== courseDate.getTime() ||
        existing.hours !== dto.hours || (existing.proofUrl ?? null) !== (dto.proofUrl ?? null))
        throw new ConflictException('Submission key already used');
      return this.view(existing);
    }
    try {
      const row = await this.entries.create({ ownerId, clientId: dto.clientId,
        title: dto.title, courseDate, hours: dto.hours, proofUrl: dto.proofUrl,
        status: 'pending', history: [{ status: 'pending', at: new Date(), actorId: ownerId }] });
      return this.view(row);
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const replay = await this.entries.findOne({ ownerId, clientId: dto.clientId });
      if (!replay || replay.title !== dto.title || replay.courseDate.getTime() !== courseDate.getTime() ||
        replay.hours !== dto.hours || (replay.proofUrl ?? null) !== (dto.proofUrl ?? null))
        throw new ConflictException('Submission key already used');
      return this.view(replay);
    }
  }
  async mine(memberId: string, before?: string) {
    const rows = await this.entries.find({ ownerId: oid(memberId),
      ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => this.view(row)),
      nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }
  async progress(memberId: string) {
    const ownerId = oid(memberId);
    const [pending, approved, rejected, totals] = await Promise.all([
      this.entries.countDocuments({ ownerId, status: 'pending' }),
      this.entries.countDocuments({ ownerId, status: 'approved' }),
      this.entries.countDocuments({ ownerId, status: 'rejected' }),
      this.entries.aggregate<{ credits: number }>([
        { $match: { ownerId, status: 'approved' } },
        { $group: { _id: null, credits: { $sum: '$hours' } } },
      ]),
    ]);
    return { credits: totals[0]?.credits ?? 0, pending, approved, rejected,
      label: 'HBN internal learning credits; not an external certification' };
  }
  async adminList(query: AdminEducationPageDto) {
    const rows = await this.entries.find({
      ...(query.status && query.status !== 'all' ? { status: query.status } : {}),
      ...(query.before ? { _id: { $lt: oid(query.before) } } : {}),
    }).sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => this.view(row, true)),
      nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }
  async review(actorId: string, entryId: string, dto: ReviewEducationDto) {
    const reason = dto.reason?.trim();
    if (dto.status === 'rejected' && (!reason || reason.length < 8))
      throw new BadRequestException('Explain the rejection or reversal');
    const allowed: EducationStatus[] = dto.status === 'approved' ? ['pending'] : ['pending', 'approved'];
    const session = await this.db.startSession();
    try {
      const result = await session.withTransaction(async () => {
        const row = await this.entries.findOneAndUpdate({ _id: oid(entryId), status: { $in: allowed } },
          { $set: { status: dto.status, reviewedBy: oid(actorId), reviewedAt: new Date(), reviewReason: reason ?? null },
            $push: { history: { status: dto.status, at: new Date(), actorId: oid(actorId), ...(reason ? { reason } : {}) } } },
          { session, returnDocument: 'after', runValidators: true });
        if (!row) throw new ConflictException('Submission is unavailable or already reviewed');
        await this.notices.create([{ ownerId: row.ownerId, relatedId: row._id,
          kind: dto.status === 'approved' ? 'education-approved' : 'education-rejected', title: row.title }], { session });
        return this.view(row, true);
      });
      if (!result) throw new ConflictException('Review was not saved');
      return result;
    } finally { await session.endSession(); }
  }
}
