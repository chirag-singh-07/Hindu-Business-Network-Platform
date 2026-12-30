import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Types, type Connection as MongoConnection, type Model } from 'mongoose';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import type { CityGroupQueryDto, CreateCityEventDto, CreateCityGroupDto } from './city-group.dto';
import { CityGroup, CityGroupEvent, CityGroupEventRsvp, CityGroupMembership } from './city-group.schema';
import { MemberNotice } from '../community/member-notice.schema';

function oid(value: string) {
  if (!/^[a-fA-F0-9]{24}$/.test(value)) throw new BadRequestException('Invalid identifier');
  return new Types.ObjectId(value);
}
function exact(value: string) { return new RegExp(`^${value.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'); }
function page<T extends { _id: Types.ObjectId }>(rows: T[], view: (row: T) => unknown) {
  return { items: rows.slice(0, 20).map(view), nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
}

@Injectable()
export class CityGroupService {
  constructor(
    @InjectModel(CityGroup.name) private readonly groups: Model<CityGroup>,
    @InjectModel(CityGroupMembership.name) private readonly memberships: Model<CityGroupMembership>,
    @InjectModel(CityGroupEvent.name) private readonly events: Model<CityGroupEvent>,
    @InjectModel(CityGroupEventRsvp.name) private readonly rsvps: Model<CityGroupEventRsvp>,
    @InjectModel(MemberNotice.name) private readonly notices: Model<MemberNotice>,
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectConnection() private readonly db: MongoConnection,
  ) {}
  private groupView(row: CityGroup) {
    return { id: String(row._id), slug: row.slug, title: row.title, city: row.city,
      state: row.state, description: row.description, status: row.status };
  }
  private eventView(row: CityGroupEvent) {
    return { id: String(row._id), groupId: String(row.groupId), title: row.title,
      description: row.description, venue: row.venue, startsAt: row.startsAt,
      endsAt: row.endsAt, capacity: row.capacity, rsvpCount: row.rsvpCount,
      status: row.status };
  }
  async publicGroups(query: CityGroupQueryDto) {
    const rows = await this.groups.find({ status: 'active',
      ...(query.city ? { city: exact(query.city) } : {}),
      ...(query.state ? { state: exact(query.state) } : {}),
      ...(query.before ? { _id: { $lt: oid(query.before) } } : {}),
    }).sort({ _id: -1 }).limit(21);
    return page(rows, row => this.groupView(row));
  }
  async publicGroup(slug: string) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new NotFoundException('Group unavailable');
    const row = await this.groups.findOne({ slug, status: 'active' });
    if (!row) throw new NotFoundException('Group unavailable');
    return this.groupView(row);
  }
  async myGroups(memberId: string, before?: string) {
    const rows = await this.memberships.find({ memberId: oid(memberId), status: 'joined',
      ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    const groups = await this.groups.find({ _id: { $in: rows.map(row => row.groupId) }, status: 'active' });
    const byId = new Map(groups.map(row => [String(row._id), row]));
    return page(rows, row => ({ membershipId: String(row._id), group: byId.has(String(row.groupId)) ? this.groupView(byId.get(String(row.groupId))!) : null }));
  }
  async join(memberId: string, groupId: string) {
    const member = oid(memberId), group = await this.groups.findOne({ _id: oid(groupId), status: 'active' });
    if (!group) throw new NotFoundException('Group unavailable');
    const row = await this.memberships.findOneAndUpdate({ groupId: group._id, memberId: member },
      { $set: { status: 'joined' } }, { upsert: true, returnDocument: 'after', runValidators: true });
    return { group: this.groupView(group), joined: row?.status === 'joined' };
  }
  async leave(memberId: string, groupId: string) {
    const row = await this.memberships.findOneAndUpdate({ groupId: oid(groupId), memberId: oid(memberId), status: 'joined' },
      { $set: { status: 'left' } }, { returnDocument: 'after' });
    if (!row) throw new NotFoundException('Joined group unavailable');
    return { left: true };
  }
  async publicEvents(groupId: string, before?: string) {
    const group = await this.groups.exists({ _id: oid(groupId), status: 'active' });
    if (!group) throw new NotFoundException('Group unavailable');
    const rows = await this.events.find({ groupId: oid(groupId), status: 'published', startsAt: { $gte: new Date() },
      ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return page(rows, row => this.eventView(row));
  }
  async publicEvent(eventId: string) {
    const row = await this.events.findOne({ _id: oid(eventId), status: 'published' });
    if (!row || !await this.groups.exists({ _id: row.groupId, status: 'active' }))
      throw new NotFoundException('Event unavailable');
    return this.eventView(row);
  }
  async myRsvps(memberId: string, before?: string) {
    const rows = await this.rsvps.find({ memberId: oid(memberId), status: { $in: ['going', 'attended'] },
      ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    const events = await this.events.find({ _id: { $in: rows.map(row => row.eventId) } });
    const byId = new Map(events.map(row => [String(row._id), row]));
    return page(rows, row => ({ id: String(row._id), eventId: String(row.eventId),
      status: row.status, checkedInAt: row.checkedInAt ?? null,
      event: byId.has(String(row.eventId)) ? this.eventView(byId.get(String(row.eventId))!) : null }));
  }
  async rsvp(memberId: string, eventId: string) {
    const member = oid(memberId), event = oid(eventId);
    const active = await this.users.exists({ _id: member, role: UserRole.Member, status: UserStatus.Active });
    if (!active) throw new NotFoundException('Member unavailable');
    const session = await this.db.startSession();
    try {
      let result: { eventId: string; status: string } | null = null;
      await session.withTransaction(async () => {
        const eventRow = await this.events.findOne({ _id: event, status: 'published', startsAt: { $gt: new Date() } }).session(session);
        if (!eventRow || !await this.groups.exists({ _id: eventRow.groupId, status: 'active' }).session(session))
          throw new ConflictException('Event unavailable');
        const previous = await this.rsvps.findOne({ eventId: event, memberId: member }).session(session);
        if (previous?.status === 'going' || previous?.status === 'attended') {
          result = { eventId, status: previous.status }; return;
        }
        const open = await this.events.findOneAndUpdate({ _id: event, status: 'published', startsAt: { $gt: new Date() },
          $expr: { $lt: ['$rsvpCount', '$capacity'] } }, { $inc: { rsvpCount: 1 } },
        { session, returnDocument: 'after' });
        if (!open || !await this.groups.exists({ _id: open.groupId, status: 'active' }).session(session))
          throw new ConflictException('Event unavailable or full');
        if (previous) {
          const changed = await this.rsvps.updateOne({ _id: previous._id, status: 'cancelled' },
            { $set: { status: 'going', checkedInAt: null } }, { session });
          if (changed.matchedCount !== 1) throw new ConflictException('Registration changed');
        } else {
          await this.rsvps.create([{ eventId: event, memberId: member, status: 'going' }], { session });
        }
        result = { eventId, status: 'going' };
      });
      if (!result) throw new ConflictException('Could not register for event');
      return result;
    } finally { await session.endSession(); }
  }
  async cancelRsvp(memberId: string, eventId: string) {
    const member = oid(memberId), event = oid(eventId), session = await this.db.startSession();
    try {
      await session.withTransaction(async () => {
        const row = await this.rsvps.findOneAndUpdate({ eventId: event, memberId: member, status: 'going' },
          { $set: { status: 'cancelled' } }, { session, returnDocument: 'after' });
        if (!row) throw new NotFoundException('Active registration unavailable');
        const released = await this.events.updateOne({ _id: event, rsvpCount: { $gt: 0 } }, { $inc: { rsvpCount: -1 } }, { session });
        if (released.matchedCount !== 1) throw new ConflictException('Event registration count changed');
      });
      return { cancelled: true };
    } finally { await session.endSession(); }
  }
  async createGroup(actorId: string, dto: CreateCityGroupDto) {
    try {
      const row = await this.groups.create({ ...dto, slug: dto.slug.toLowerCase(), createdBy: oid(actorId), status: 'active' });
      return this.groupView(row);
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException('Group slug already exists');
      throw error;
    }
  }
  async adminGroups(before?: string) {
    const rows = await this.groups.find({ ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return page(rows, row => this.groupView(row));
  }
  async groupStatus(groupId: string, status: 'active' | 'paused') {
    const row = await this.groups.findOneAndUpdate({ _id: oid(groupId) }, { $set: { status } }, { returnDocument: 'after', runValidators: true });
    if (!row) throw new NotFoundException('Group unavailable');
    return this.groupView(row);
  }
  async createEvent(actorId: string, groupId: string, dto: CreateCityEventDto) {
    const group = await this.groups.exists({ _id: oid(groupId), status: 'active' });
    if (!group) throw new NotFoundException('Group unavailable');
    const startsAt = new Date(dto.startsAt), endsAt = new Date(dto.endsAt);
    if (!Number.isFinite(startsAt.getTime()) || startsAt.getTime() < Date.now() + 5 * 60_000 ||
      startsAt.getTime() > Date.now() + 366 * 24 * 60 * 60_000 ||
      !Number.isFinite(endsAt.getTime()) || endsAt <= startsAt || endsAt.getTime() - startsAt.getTime() > 12 * 60 * 60_000)
      throw new BadRequestException('Event must start in the next year and last at most 12 hours');
    const row = await this.events.create({ groupId: oid(groupId), title: dto.title.trim(),
      description: dto.description.trim(), venue: dto.venue.trim(), startsAt, endsAt,
      capacity: dto.capacity, status: 'draft', rsvpCount: 0, createdBy: oid(actorId) });
    return this.eventView(row);
  }
  async adminEvents(groupId: string, before?: string) {
    const rows = await this.events.find({ groupId: oid(groupId),
      ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return page(rows, row => this.eventView(row));
  }
  async groupReport(groupId: string) {
    const group = await this.groups.findById(oid(groupId));
    if (!group) throw new NotFoundException('Group unavailable');
    const eventIds = await this.events.distinct('_id', { groupId: group._id });
    const [joinedMembers, totalEvents, publishedEvents, going, attended] = await Promise.all([
      this.memberships.countDocuments({ groupId: group._id, status: 'joined' }),
      this.events.countDocuments({ groupId: group._id }),
      this.events.countDocuments({ groupId: group._id, status: 'published' }),
      this.rsvps.countDocuments({ eventId: { $in: eventIds }, status: 'going' }),
      this.rsvps.countDocuments({ eventId: { $in: eventIds }, status: 'attended' }),
    ]);
    return { group: this.groupView(group), joinedMembers, totalEvents, publishedEvents, going, attended };
  }
  async remindAttendees(eventId: string) {
    const event = await this.events.findById(oid(eventId));
    const now = Date.now();
    if (!event || event.status !== 'published' || event.startsAt.getTime() < now + 60 * 60_000 ||
      event.startsAt.getTime() > now + 48 * 60 * 60_000 ||
      !await this.groups.exists({ _id: event.groupId, status: 'active' }))
      throw new ConflictException('Reminder is available 1 to 48 hours before an active event');
    const attendees = await this.rsvps.find({ eventId: event._id, status: 'going' }).select('memberId').lean();
    if (!attendees.length) return { notified: 0 };
    const actions = attendees.map(attendee => ({
      updateOne: {
        filter: { ownerId: attendee.memberId, kind: 'event-reminder' as const, relatedId: event._id },
        update: { $setOnInsert: { ownerId: attendee.memberId, kind: 'event-reminder' as const, relatedId: event._id, title: event.title } },
        upsert: true,
      },
    }));
    const result = await this.notices.bulkWrite(actions, { ordered: false });
    return { notified: result.upsertedCount };
  }
  async eventStatus(eventId: string, status: 'published' | 'cancelled') {
    if (status === 'cancelled') {
      const session = await this.db.startSession();
      try {
        let cancelled: CityGroupEvent | null = null;
        await session.withTransaction(async () => {
          const row = await this.events.findOneAndUpdate({ _id: oid(eventId), status: { $in: ['draft', 'published'] } },
            { $set: { status: 'cancelled' } }, { session, returnDocument: 'after', runValidators: true });
          if (!row) throw new ConflictException('Event unavailable or already cancelled');
          const attendees = await this.rsvps.find({ eventId: row._id, status: { $in: ['going', 'attended'] } })
            .select('memberId').session(session);
          if (attendees.length) await this.notices.insertMany(attendees.map(attendee => ({
            ownerId: attendee.memberId, kind: 'event-cancelled', relatedId: row._id, title: row.title,
          })), { session });
          cancelled = row;
        });
        if (!cancelled) throw new ConflictException('Event cancellation failed');
        return this.eventView(cancelled);
      } finally { await session.endSession(); }
    }
    const row = await this.events.findOne({ _id: oid(eventId) });
    if (!row) throw new NotFoundException('Event unavailable');
    if (status === 'published' && (row.status !== 'draft' || row.startsAt <= new Date() ||
      !await this.groups.exists({ _id: row.groupId, status: 'active' })))
      throw new ConflictException('Only a future draft in an active group can be published');
    const updated = await this.events.findOneAndUpdate({ _id: row._id, status: row.status },
      { $set: { status } }, { returnDocument: 'after', runValidators: true });
    if (!updated) throw new ConflictException('Event state changed');
    return this.eventView(updated);
  }
  async adminRsvps(eventId: string, before?: string) {
    const rows = await this.rsvps.find({ eventId: oid(eventId),
      ...(before ? { _id: { $lt: oid(before) } } : {}) }).sort({ _id: -1 }).limit(21);
    return page(rows, row => ({ id: String(row._id), memberId: String(row.memberId), status: row.status, checkedInAt: row.checkedInAt ?? null }));
  }
  async checkIn(actorId: string, eventId: string, memberId: string) {
    const event = await this.events.findOne({ _id: oid(eventId), status: 'published' });
    if (!event || event.startsAt.getTime() > Date.now() + 2 * 60 * 60_000 || event.endsAt.getTime() < Date.now() - 12 * 60 * 60_000)
      throw new ConflictException('Check-in is not open');
    const row = await this.rsvps.findOneAndUpdate({ eventId: event._id, memberId: oid(memberId), status: 'going' },
      { $set: { status: 'attended', checkedInAt: new Date(), checkedInBy: oid(actorId) } },
      { returnDocument: 'after', runValidators: true });
    if (!row) throw new NotFoundException('Active registration unavailable');
    return { eventId, memberId, status: row.status, checkedInAt: row.checkedInAt };
  }
}
