import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import { Connection, ConnectionStatus } from '../connections/schemas/connection.schema';
import type { Block } from '../community/community.schema';
import type { CreateBusinessLeadDto, ChangeBusinessLeadDto, ReviewBusinessLeadDto } from './business-lead.dto';
import { BusinessLead, type LeadStatus } from './business-lead.schema';

function oid(value: string): Types.ObjectId {
  if (!/^[a-fA-F0-9]{24}$/.test(value)) throw new BadRequestException('Invalid identifier');
  return new Types.ObjectId(value);
}

@Injectable()
export class BusinessLeadService {
  constructor(
    @InjectModel(BusinessLead.name) private readonly leads: Model<BusinessLead>,
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Connection.name) private readonly connections: Model<Connection>,
    @InjectModel('MemberBlock') private readonly blocks: Model<Block>,
  ) {}

  private view(row: BusinessLead) {
    return { id: String(row._id), senderId: String(row.senderId), recipientId: String(row.recipientId),
      title: row.title, summary: row.summary, status: row.status,
      history: row.history.map(event => ({ status: event.status, at: event.at })),
      createdAt: row.createdAt, updatedAt: row.updatedAt };
  }

  async create(senderId: string, dto: CreateBusinessLeadDto) {
    const sender = oid(senderId);
    const recipient = oid(dto.recipientId);
    if (sender.equals(recipient)) throw new BadRequestException('Choose another member');
    const title = dto.title.trim();
    const summary = dto.summary.trim();
    const previous = await this.leads.findOne({ senderId: sender, clientId: dto.clientId });
    if (previous) {
      if (!previous.recipientId.equals(recipient) || previous.title !== title || previous.summary !== summary)
        throw new ConflictException('This request ID belongs to another lead');
      return this.view(previous);
    }
    const [active, connection, blocked] = await Promise.all([
      this.users.exists({ _id: recipient, role: UserRole.Member, status: UserStatus.Active }),
      this.connections.exists({ status: ConnectionStatus.Accepted,
        $or: [{ memberAId: sender, memberBId: recipient }, { memberAId: recipient, memberBId: sender }] }),
      this.blocks.exists({ $or: [{ owner: sender, peer: recipient }, { owner: recipient, peer: sender }] }),
    ]);
    if (!active || !connection || blocked) throw new NotFoundException('Connected member unavailable');
    if (/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(dto.summary) || /(?:\+?\d[\s().-]*){10,}/.test(dto.summary))
      throw new BadRequestException('Remove third-party contact details from the lead');
    const duplicate = await this.leads.exists({ senderId: sender, recipientId: recipient, title,
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } });
    if (duplicate) throw new ConflictException('This lead was already sent recently');
    const now = new Date();
    try {
      const row = await this.leads.create({ senderId: sender, recipientId: recipient, clientId: dto.clientId,
        title, summary, status: 'sent', history: [{ status: 'sent', at: now, actorId: sender }] });
      return this.view(row);
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const raced = await this.leads.findOne({ senderId: sender, clientId: dto.clientId });
      if (raced && raced.recipientId.equals(recipient) && raced.title === title && raced.summary === summary)
        return this.view(raced);
      throw new ConflictException('This lead was already sent');
    }
  }

  async list(memberId: string, side: 'sent' | 'received', before?: string) {
    const member = oid(memberId);
    const rows = await this.leads.find({ [side === 'sent' ? 'senderId' : 'recipientId']: member,
      ...(before ? { _id: { $lt: oid(before) } } : {}),
    }).sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => this.view(row)),
      nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }

  async one(memberId: string, leadId: string) {
    const member = oid(memberId);
    const row = await this.leads.findOne({ _id: oid(leadId), $or: [{ senderId: member }, { recipientId: member }] });
    if (!row) throw new NotFoundException('Lead unavailable');
    return this.view(row);
  }

  async stats(memberId: string) {
    const member = oid(memberId);
    const [sent, received, won] = await Promise.all([
      this.leads.countDocuments({ senderId: member }),
      this.leads.countDocuments({ recipientId: member }),
      this.leads.countDocuments({ recipientId: member, status: 'won' }),
    ]);
    return { sent, received, wonReported: won };
  }

  async change(memberId: string, leadId: string, dto: ChangeBusinessLeadDto) {
    const actor = oid(memberId);
    const target = dto.status;
    const allowed: Record<LeadStatus, LeadStatus[]> = {
      sent: ['accepted', 'declined', 'withdrawn'], accepted: ['contacted', 'lost'],
      contacted: ['won', 'lost'], won: [], lost: [], declined: [], withdrawn: [],
    };
    const current = await this.leads.findOne({ _id: oid(leadId), $or: [{ senderId: actor }, { recipientId: actor }] });
    if (!current) throw new NotFoundException('Lead unavailable');
    if (target === 'withdrawn' ? !current.senderId.equals(actor) : !current.recipientId.equals(actor))
      throw new ForbiddenException('Only the correct participant can change this lead');
    if (!allowed[current.status].includes(target)) throw new ConflictException('Invalid lead transition');
    const updated = await this.leads.findOneAndUpdate({ _id: current._id, status: current.status },
      { $set: { status: target }, $push: { history: { status: target, at: new Date(), actorId: actor } } },
      { returnDocument: 'after', runValidators: true });
    if (!updated) throw new ConflictException('Lead changed. Refresh and try again');
    return this.view(updated);
  }

  async adminList(before?: string) {
    const rows = await this.leads.find({ ...(before ? { _id: { $lt: oid(before) } } : {}) })
      .sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => ({ ...this.view(row), staffFlagged: row.staffFlagged ?? false })),
      nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }

  async review(actorId: string, leadId: string, dto: ReviewBusinessLeadDto) {
    const row = await this.leads.findOneAndUpdate({ _id: oid(leadId) },
      { $set: { staffFlagged: dto.flagged, staffReason: dto.reason.trim(),
        staffReviewedBy: oid(actorId), staffReviewedAt: new Date() } },
      { returnDocument: 'after', runValidators: true });
    if (!row) throw new NotFoundException('Lead unavailable');
    return { ...this.view(row), staffFlagged: row.staffFlagged };
  }
}
