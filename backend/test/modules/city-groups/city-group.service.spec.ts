import { ConflictException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { CityGroupService } from '../../../src/modules/city-groups/city-group.service';

describe('CityGroupService event registration', () => {
  const member = new Types.ObjectId('650000000000000000000001');
  const eventId = new Types.ObjectId('650000000000000000000002');
  const groupId = new Types.ObjectId('650000000000000000000003');
  const session = { withTransaction: jest.fn(async (fn: () => Promise<void>) => fn()), endSession: jest.fn() };
  const groups = { find: jest.fn(), findOne: jest.fn(), findById: jest.fn(), exists: jest.fn() };
  const memberships = { findOneAndUpdate: jest.fn(), countDocuments: jest.fn() };
  const events = { findOneAndUpdate: jest.fn(), updateOne: jest.fn(), findOne: jest.fn(), findById: jest.fn(), find: jest.fn(), distinct: jest.fn(), countDocuments: jest.fn() };
  const rsvps = { findOne: jest.fn(), findOneAndUpdate: jest.fn(), updateOne: jest.fn(), create: jest.fn(), find: jest.fn(), countDocuments: jest.fn() };
  const notices = { insertMany: jest.fn(), bulkWrite: jest.fn() };
  const users = { exists: jest.fn() };
  const db = { startSession: jest.fn().mockResolvedValue(session) };
  const service = new CityGroupService(groups as never, memberships as never, events as never, rsvps as never, notices as never, users as never, db as never);
  beforeEach(() => {
    jest.clearAllMocks();
    users.exists.mockResolvedValue(true);
    rsvps.findOne.mockReturnValue({ session: jest.fn().mockResolvedValue(null) });
    events.findOne.mockReturnValue({ session: jest.fn().mockResolvedValue({ groupId }) });
    events.findOneAndUpdate.mockResolvedValue({ _id: eventId, groupId });
    groups.exists.mockReturnValue({ session: jest.fn().mockResolvedValue(true) });
    rsvps.create.mockResolvedValue([]);
  });
  it('reserves a seat and creates one RSVP in a transaction', async () => {
    await expect(service.rsvp(member.toString(), eventId.toString())).resolves.toEqual({ eventId: eventId.toString(), status: 'going' });
    expect(session.withTransaction).toHaveBeenCalled();
    expect(events.findOneAndUpdate).toHaveBeenCalledWith(expect.objectContaining({ _id: eventId,
      status: 'published', $expr: { $lt: ['$rsvpCount', '$capacity'] } }),
    { $inc: { rsvpCount: 1 } }, { session, returnDocument: 'after' });
    expect(rsvps.create).toHaveBeenCalledWith([{ eventId, memberId: member, status: 'going' }], { session });
  });
  it('replays an existing RSVP without taking another seat', async () => {
    rsvps.findOne.mockReturnValue({ session: jest.fn().mockResolvedValue({ status: 'going' }) });
    await expect(service.rsvp(member.toString(), eventId.toString())).resolves.toEqual({ eventId: eventId.toString(), status: 'going' });
    expect(events.findOneAndUpdate).not.toHaveBeenCalled();
  });
  it('fails closed when capacity is exhausted', async () => {
    events.findOneAndUpdate.mockResolvedValue(null);
    await expect(service.rsvp(member.toString(), eventId.toString())).rejects.toThrow(ConflictException);
    expect(rsvps.create).not.toHaveBeenCalled();
  });
  it('does not allow a missing public event to be read', async () => {
    events.findOne.mockResolvedValue(null);
    await expect(service.publicEvent(eventId.toString())).rejects.toThrow(NotFoundException);
  });
  it('shows cancelled events to their registered members', async () => {
    rsvps.find.mockReturnValue({ sort: () => ({ limit: async () => [
      { _id: new Types.ObjectId(), eventId, status: 'going', checkedInAt: null },
    ] }) });
    events.find.mockResolvedValue([{ _id: eventId, groupId, status: 'cancelled', title: 'City evening' }]);
    const result = await service.myRsvps(member.toString());
    expect(rsvps.find).toHaveBeenCalledWith(expect.objectContaining({ memberId: member,
      status: { $in: ['going', 'attended'] } }));
    expect(result.items).toEqual([expect.objectContaining({ status: 'going',
      event: expect.objectContaining({ status: 'cancelled', title: 'City evening' }) })]);
  });
  it('cancels an event and creates a durable notice for registered members together', async () => {
    events.findOneAndUpdate.mockResolvedValue({ _id: eventId, title: 'City evening', status: 'cancelled', groupId });
    rsvps.find.mockReturnValue({ select: () => ({ session: async () => [{ memberId: member }] }) });
    notices.insertMany.mockResolvedValue([]);
    await service.eventStatus(String(eventId), 'cancelled');
    expect(session.withTransaction).toHaveBeenCalled();
    expect(events.findOneAndUpdate).toHaveBeenCalledWith(expect.objectContaining({ _id: eventId, status: { $in: ['draft', 'published'] } }),
      { $set: { status: 'cancelled' } }, { session, returnDocument: 'after', runValidators: true });
    expect(notices.insertMany).toHaveBeenCalledWith([{ ownerId: member, kind: 'event-cancelled', relatedId: eventId, title: 'City evening' }], { session });
  });
  it('reports current joined, event and attendance counts without member details', async () => {
    groups.findById.mockResolvedValue({ _id: groupId, slug: 'city', title: 'City group', city: 'Delhi', state: 'Delhi', description: 'A city group', status: 'active' });
    events.distinct.mockResolvedValue([eventId]);
    memberships.countDocuments.mockResolvedValue(12);
    events.countDocuments.mockResolvedValueOnce(3).mockResolvedValueOnce(2);
    rsvps.countDocuments.mockResolvedValueOnce(4).mockResolvedValueOnce(7);
    await expect(service.groupReport(String(groupId))).resolves.toEqual(expect.objectContaining({ joinedMembers: 12, totalEvents: 3, publishedEvents: 2, going: 4, attended: 7 }));
    expect(rsvps.countDocuments).toHaveBeenCalledWith({ eventId: { $in: [eventId] }, status: 'attended' });
  });
  it('sends at most one reminder per registered member for a near-future active event', async () => {
    events.findById.mockResolvedValue({ _id: eventId, groupId, status: 'published', startsAt: new Date(Date.now() + 2 * 60 * 60_000), title: 'City evening' });
    groups.exists.mockResolvedValue(true);
    rsvps.find.mockReturnValue({ select: () => ({ lean: async () => [{ memberId: member }] }) });
    notices.bulkWrite.mockResolvedValue({ upsertedCount: 1 });
    await expect(service.remindAttendees(String(eventId))).resolves.toEqual({ notified: 1 });
    expect(notices.bulkWrite).toHaveBeenCalledWith([expect.objectContaining({ updateOne: expect.objectContaining({
      filter: { ownerId: member, kind: 'event-reminder', relatedId: eventId }, upsert: true,
    }) })], { ordered: false });
  });
  it('does not remind attendees of a cancelled event', async () => {
    events.findById.mockResolvedValue({ _id: eventId, status: 'cancelled', startsAt: new Date(Date.now() + 2 * 60 * 60_000) });
    await expect(service.remindAttendees(String(eventId))).rejects.toThrow(ConflictException);
    expect(notices.bulkWrite).not.toHaveBeenCalled();
  });
});
