import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { Connection, ConnectionStatus } from '../connections/schemas/connection.schema';
import type { Block } from '../community/community.schema';
import { BusinessLead } from '../business-leads/business-lead.schema';
import type { CreateClosedBusinessDto, CreateMeetingDto, StaffReviewDto } from './networking.dto';
import { ClosedBusinessRecord, OneToOneMeeting, type ActivityStatus } from './networking.schema';

function oid(value: string): Types.ObjectId {
  if (!/^[a-fA-F0-9]{24}$/.test(value)) throw new BadRequestException('Invalid identifier');
  return new Types.ObjectId(value);
}
function date(value: string): Date {
  const result = new Date(value);
  const now = Date.now();
  if (!Number.isFinite(result.getTime()) || result.getTime() > now + 24 * 60 * 60 * 1000 || result.getTime() < now - 366 * 24 * 60 * 60 * 1000)
    throw new BadRequestException('Date must be within the past year');
  return result;
}
function page<T extends { _id: Types.ObjectId }>(rows: T[], view: (row: T) => unknown) {
  return { items: rows.slice(0, 20).map(view), nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
}

@Injectable()
export class NetworkingService {
  constructor(
    @InjectModel(OneToOneMeeting.name) private readonly meetings: Model<OneToOneMeeting>,
    @InjectModel(ClosedBusinessRecord.name) private readonly deals: Model<ClosedBusinessRecord>,
    @InjectModel(BusinessLead.name) private readonly leads: Model<BusinessLead>,
    @InjectModel(Connection.name) private readonly connections: Model<Connection>,
    @InjectModel('MemberBlock') private readonly blocks: Model<Block>,
  ) {}

  private meetingView(row: OneToOneMeeting) {
    return { id: String(row._id), initiatorId: String(row.initiatorId), peerId: String(row.peerId),
      topic: row.topic, happenedAt: row.happenedAt, status: row.status,
      history: row.history.map(event => ({ status: event.status, at: event.at, reason: event.reason })),
      createdAt: row.createdAt, updatedAt: row.updatedAt };
  }
  private dealView(row: ClosedBusinessRecord) {
    return { id: String(row._id), leadId: String(row.leadId), sellerId: String(row.sellerId),
      referrerId: String(row.referrerId), amountMinor: row.amountMinor, currency: 'INR',
      occurredAt: row.occurredAt, status: row.status,
      history: row.history.map(event => ({ status: event.status, at: event.at, reason: event.reason })),
      createdAt: row.createdAt, updatedAt: row.updatedAt };
  }
  private async connected(a: Types.ObjectId, b: Types.ObjectId) {
    if (a.equals(b)) throw new BadRequestException('Choose another member');
    const [connection, blocked] = await Promise.all([
      this.connections.exists({ status: ConnectionStatus.Accepted,
        $or: [{ memberAId: a, memberBId: b }, { memberAId: b, memberBId: a }] }),
      this.blocks.exists({ $or: [{ owner: a, peer: b }, { owner: b, peer: a }] }),
    ]);
    if (!connection || blocked) throw new NotFoundException('Connected member unavailable');
  }

  async createMeeting(memberId: string, dto: CreateMeetingDto) {
    const initiator = oid(memberId), peer = oid(dto.peerId);
    const happenedAt = date(dto.happenedAt), topic = dto.topic.trim();
    const previous = await this.meetings.findOne({ initiatorId: initiator, clientId: dto.clientId });
    if (previous) {
      if (!previous.peerId.equals(peer) || previous.topic !== topic || previous.happenedAt.getTime() !== happenedAt.getTime())
        throw new ConflictException('This request ID belongs to another meeting');
      return this.meetingView(previous);
    }
    await this.connected(initiator, peer);
    try {
      const row = await this.meetings.create({ initiatorId: initiator, peerId: peer, clientId: dto.clientId,
        topic, happenedAt, status: 'pending', history: [{ status: 'pending', at: new Date(), actorId: initiator }] });
      return this.meetingView(row);
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const raced = await this.meetings.findOne({ initiatorId: initiator, clientId: dto.clientId });
      if (raced && raced.peerId.equals(peer) && raced.topic === topic && raced.happenedAt.getTime() === happenedAt.getTime())
        return this.meetingView(raced);
      throw new ConflictException('Meeting already recorded');
    }
  }

  async meetingsFor(memberId: string, before?: string) {
    const member = oid(memberId);
    const rows = await this.meetings.find({ $or: [{ initiatorId: member }, { peerId: member }],
      ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return page(rows, row => this.meetingView(row));
  }

  async changeMeeting(memberId: string, recordId: string, status: 'confirmed' | 'declined' | 'withdrawn') {
    const actor = oid(memberId);
    const current = await this.meetings.findOne({ _id: oid(recordId), $or: [{ initiatorId: actor }, { peerId: actor }] });
    if (!current) throw new NotFoundException('Meeting unavailable');
    if (status === 'withdrawn' ? !current.initiatorId.equals(actor) : !current.peerId.equals(actor))
      throw new ForbiddenException('Only the correct participant can update this meeting');
    if (current.status !== 'pending') throw new ConflictException('Meeting is no longer pending');
    const row = await this.meetings.findOneAndUpdate({ _id: current._id, status: 'pending' },
      { $set: { status }, $push: { history: { status, at: new Date(), actorId: actor } } },
      { returnDocument: 'after', runValidators: true });
    if (!row) throw new ConflictException('Meeting changed. Refresh and try again');
    return this.meetingView(row);
  }

  async createDeal(memberId: string, dto: CreateClosedBusinessDto) {
    const seller = oid(memberId), leadId = oid(dto.leadId), occurredAt = date(dto.occurredAt);
    const lead = await this.leads.findOne({ _id: leadId, recipientId: seller, status: 'won' });
    if (!lead) throw new NotFoundException('Eligible won lead unavailable');
    if (!Number.isSafeInteger(dto.amountMinor)) throw new BadRequestException('Invalid amount');
    const previous = await this.deals.findOne({ sellerId: seller, clientId: dto.clientId });
    if (previous) {
      if (!previous.leadId.equals(leadId) || previous.amountMinor !== dto.amountMinor || previous.occurredAt.getTime() !== occurredAt.getTime())
        throw new ConflictException('This request ID belongs to another deal');
      return this.dealView(previous);
    }
    await this.connected(seller, lead.senderId);
    if (await this.deals.exists({ leadId, active: true })) throw new ConflictException('An active record already exists for this lead');
    try {
      const row = await this.deals.create({ leadId, sellerId: seller, referrerId: lead.senderId,
        clientId: dto.clientId, amountMinor: dto.amountMinor, occurredAt, status: 'pending', active: true,
        history: [{ status: 'pending', at: new Date(), actorId: seller }] });
      return this.dealView(row);
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const raced = await this.deals.findOne({ sellerId: seller, clientId: dto.clientId });
      if (raced && raced.leadId.equals(leadId) && raced.amountMinor === dto.amountMinor && raced.occurredAt.getTime() === occurredAt.getTime())
        return this.dealView(raced);
      throw new ConflictException('An active record already exists for this lead');
    }
  }

  async dealsFor(memberId: string, before?: string) {
    const member = oid(memberId);
    const rows = await this.deals.find({ $or: [{ sellerId: member }, { referrerId: member }],
      ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return page(rows, row => this.dealView(row));
  }

  async changeDeal(memberId: string, recordId: string, status: 'confirmed' | 'declined' | 'withdrawn' | 'reversed', reason?: string) {
    const actor = oid(memberId);
    const current = await this.deals.findOne({ _id: oid(recordId), $or: [{ sellerId: actor }, { referrerId: actor }] });
    if (!current) throw new NotFoundException('Closed-business record unavailable');
    if (status === 'withdrawn' ? !current.sellerId.equals(actor) :
      status !== 'reversed' && !current.referrerId.equals(actor))
      throw new ForbiddenException('Only the correct participant can update this record');
    const from: ActivityStatus = status === 'reversed' ? 'confirmed' : 'pending';
    if (current.status !== from) throw new ConflictException('Invalid record transition');
    if (status === 'reversed' && (!reason || reason.trim().length < 8)) throw new BadRequestException('Give a reason for the reversal');
    const row = await this.deals.findOneAndUpdate({ _id: current._id, status: from },
      { $set: { status, active: status === 'confirmed' },
        $push: { history: { status, at: new Date(), actorId: actor, ...(reason ? { reason: reason.trim() } : {}) } } },
      { returnDocument: 'after', runValidators: true });
    if (!row) throw new ConflictException('Record changed. Refresh and try again');
    return this.dealView(row);
  }

  async stats(memberId: string) {
    const member = oid(memberId);
    const [meetings, deals, amount] = await Promise.all([
      this.meetings.countDocuments({ status: 'confirmed', $or: [{ initiatorId: member }, { peerId: member }] }),
      this.deals.countDocuments({ sellerId: member, status: 'confirmed' }),
      this.deals.aggregate<{ total: number }>([{ $match: { sellerId: member, status: 'confirmed' } },
        { $group: { _id: null, total: { $sum: '$amountMinor' } } }]),
    ]);
    return { confirmedMeetings: meetings, confirmedDeals: deals, confirmedAmountMinor: amount[0]?.total ?? 0, currency: 'INR' };
  }

  async adminMeetings(before?: string) {
    const rows = await this.meetings.find({ ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return page(rows, row => this.meetingView(row));
  }
  async adminDeals(before?: string) {
    const rows = await this.deals.find({ ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return page(rows, row => ({ ...this.dealView(row), staffFlagged: row.staffFlagged ?? false }));
  }
  async reviewDeal(actorId: string, recordId: string, dto: StaffReviewDto) {
    const row = await this.deals.findOneAndUpdate({ _id: oid(recordId) },
      { $set: { staffFlagged: dto.flagged, staffReason: dto.reason.trim(),
        staffReviewedBy: oid(actorId), staffReviewedAt: new Date() } },
      { returnDocument: 'after', runValidators: true });
    if (!row) throw new NotFoundException('Closed-business record unavailable');
    return { ...this.dealView(row), staffFlagged: row.staffFlagged };
  }
}
