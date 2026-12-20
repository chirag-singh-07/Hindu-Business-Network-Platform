import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import { BusinessRequirement, RequirementResponse, type RequirementStatus } from './requirement.schema';
import type { CreateRequirementDto, RequirementQueryDto, RespondRequirementDto, ReviewRequirementDto } from './requirement.dto';

function oid(value: string) {
  if (!/^[a-fA-F0-9]{24}$/.test(value)) throw new BadRequestException('Invalid record');
  return new Types.ObjectId(value);
}
@Injectable()
export class RequirementService {
  constructor(
    @InjectModel(BusinessRequirement.name) private readonly requirements: Model<BusinessRequirement>,
    @InjectModel(RequirementResponse.name) private readonly responses: Model<RequirementResponse>,
    @InjectModel(User.name) private readonly users: Model<User>,
  ) {}
  private view(row: BusinessRequirement) {
    return { id: String(row._id), kind: row.kind, title: row.title,
      description: row.description, city: row.city, state: row.state,
      status: row.status, createdAt: row.createdAt, updatedAt: row.updatedAt };
  }
  async publicList(query: RequirementQueryDto) {
    const rows = await this.requirements.find({ status: 'approved',
      ...(query.kind ? { kind: query.kind } : {}),
      ...(query.before ? { _id: { $lt: oid(query.before) } } : {}),
    }).sort({ _id: -1 }).limit(21);
    // A suspended or deleted owner's listing must not remain public.
    const active = await this.users.find({ _id: { $in: rows.map(row => row.ownerId) },
      role: UserRole.Member, status: UserStatus.Active }).select('_id').lean();
    const allowed = new Set(active.map(row => String(row._id)));
    const visible = rows.filter(row => allowed.has(String(row.ownerId)));
    return { items: visible.slice(0, 20).map(row => this.view(row)),
      nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }
  async publicOne(recordId: string) {
    const row = await this.requirements.findOne({ _id: oid(recordId), status: 'approved' });
    if (!row) throw new NotFoundException('Requirement unavailable');
    const owner = await this.users.exists({ _id: row.ownerId, role: UserRole.Member, status: UserStatus.Active });
    if (!owner) throw new NotFoundException('Requirement unavailable');
    return this.view(row);
  }
  async mine(userId: string, before?: string) {
    const rows = await this.requirements.find({ ownerId: oid(userId),
      ...(before ? { _id: { $lt: oid(before) } } : {}),
    }).sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => this.view(row)),
      nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }
  async create(userId: string, dto: CreateRequirementDto) {
    const row = await this.requirements.create({ ownerId: oid(userId), kind: dto.kind,
      title: dto.title.trim(), description: dto.description.trim(),
      city: dto.city.trim(), state: dto.state.trim(), status: 'pending' });
    return this.view(row);
  }
  async close(userId: string, recordId: string) {
    const row = await this.requirements.findOneAndUpdate({ _id: oid(recordId), ownerId: oid(userId),
      status: { $in: ['pending', 'approved', 'rejected'] } },
    { $set: { status: 'closed' } }, { new: true });
    if (!row) throw new NotFoundException('Requirement unavailable');
    return this.view(row);
  }
  async respond(userId: string, recordId: string, dto: RespondRequirementDto) {
    const requirement = await this.requirements.findOne({ _id: oid(recordId), status: 'approved' });
    if (!requirement || !await this.users.exists({ _id: requirement.ownerId,
      role: UserRole.Member, status: UserStatus.Active }))
      throw new NotFoundException('Requirement unavailable');
    if (String(requirement.ownerId) === userId) throw new ForbiddenException('Cannot respond to your own requirement');
    try {
      const response = await this.responses.create({ requirementId: requirement._id,
        senderId: oid(userId), message: dto.message.trim() });
      return { id: String(response._id), requirementId: recordId, createdAt: response.createdAt };
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new ConflictException('You have already responded to this requirement');
      throw error;
    }
  }
  async responsesForOwner(userId: string, recordId: string, before?: string) {
    const requirement = await this.requirements.findOne({ _id: oid(recordId), ownerId: oid(userId) });
    if (!requirement) throw new NotFoundException('Requirement unavailable');
    const rows = await this.responses.find({ requirementId: requirement._id,
      ...(before ? { _id: { $lt: oid(before) } } : {}),
    }).sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => ({ id: String(row._id),
      senderId: String(row.senderId), message: row.message, createdAt: row.createdAt })),
      nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }
  async adminList(status?: string, before?: string) {
    if (status && !['pending', 'approved', 'rejected', 'closed'].includes(status))
      throw new BadRequestException('Invalid status');
    const rows = await this.requirements.find({ ...(status ? { status: status as RequirementStatus } : {}),
      ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => ({ ...this.view(row), ownerId: String(row.ownerId) })),
      nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }
  async review(actorId: string, recordId: string, dto: ReviewRequirementDto) {
    const row = await this.requirements.findOneAndUpdate({ _id: oid(recordId), status: 'pending' },
      { $set: { status: dto.decision, reviewReason: dto.reason.trim(),
        reviewedBy: oid(actorId), reviewedAt: new Date() } }, { new: true });
    if (!row) throw new ConflictException('Requirement is no longer pending');
    return { ...this.view(row), ownerId: String(row.ownerId) };
  }
}
