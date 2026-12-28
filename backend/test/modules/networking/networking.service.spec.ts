import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { NetworkingService } from '../../../src/modules/networking/networking.service';

describe('NetworkingService activity authority', () => {
  const seller = new Types.ObjectId('650000000000000000000001');
  const referrer = new Types.ObjectId('650000000000000000000002');
  const recordId = new Types.ObjectId('650000000000000000000003');
  const leadId = new Types.ObjectId('650000000000000000000004');
  const now = new Date('2026-12-20T00:00:00.000Z');
  const meeting = { _id: recordId, initiatorId: seller, peerId: referrer, clientId: 'a'.repeat(32),
    topic: 'Discuss regional supply options', happenedAt: now, status: 'pending', history: [], createdAt: now, updatedAt: now };
  const deal = { _id: recordId, leadId, sellerId: seller, referrerId: referrer,
    amountMinor: 500000, occurredAt: now, status: 'pending', active: true, history: [], createdAt: now, updatedAt: now };
  const meetings = { findOne: jest.fn(), findOneAndUpdate: jest.fn(), create: jest.fn(), countDocuments: jest.fn() };
  const deals = { findOne: jest.fn(), findOneAndUpdate: jest.fn(), create: jest.fn(), exists: jest.fn(), countDocuments: jest.fn(), aggregate: jest.fn() };
  const leads = { findOne: jest.fn() };
  const connections = { exists: jest.fn() };
  const blocks = { exists: jest.fn() };
  const service = new NetworkingService(meetings as never, deals as never, leads as never, connections as never, blocks as never);
  beforeEach(() => { jest.clearAllMocks(); meetings.findOne.mockResolvedValue(meeting); deals.findOne.mockResolvedValue(deal);
    leads.findOne.mockResolvedValue({ _id: leadId, senderId: referrer, recipientId: seller, status: 'won' });
    connections.exists.mockResolvedValue(true); blocks.exists.mockResolvedValue(false); deals.exists.mockResolvedValue(false); });

  it('requires the other participant to confirm a meeting', async () => {
    await expect(service.changeMeeting(seller.toString(), recordId.toString(), 'confirmed')).rejects.toThrow(ForbiddenException);
    meetings.findOneAndUpdate.mockResolvedValue({ ...meeting, status: 'confirmed' });
    await service.changeMeeting(referrer.toString(), recordId.toString(), 'confirmed');
    expect(meetings.findOneAndUpdate).toHaveBeenCalledWith({ _id: recordId, status: 'pending' },
      expect.objectContaining({ $set: { status: 'confirmed' }, $push: expect.any(Object) }),
      { returnDocument: 'after', runValidators: true });
  });
  it('replays a meeting request ID without inserting another record', async () => {
    await expect(service.createMeeting(seller.toString(), { peerId: referrer.toString(), clientId: meeting.clientId,
      topic: meeting.topic, happenedAt: now.toISOString() })).resolves.toMatchObject({ id: recordId.toString() });
    expect(meetings.create).not.toHaveBeenCalled();
  });
  it('requires a won lead with the caller as seller', async () => {
    leads.findOne.mockResolvedValue(null);
    await expect(service.createDeal(seller.toString(), { leadId: leadId.toString(), clientId: 'b'.repeat(32),
      amountMinor: 500000, occurredAt: now.toISOString() })).rejects.toThrow(NotFoundException);
    expect(deals.create).not.toHaveBeenCalled();
  });
  it('requires the referrer to confirm and blocks stale transitions', async () => {
    await expect(service.changeDeal(seller.toString(), recordId.toString(), 'confirmed')).rejects.toThrow(ForbiddenException);
    deals.findOneAndUpdate.mockResolvedValue({ ...deal, status: 'confirmed' });
    await service.changeDeal(referrer.toString(), recordId.toString(), 'confirmed');
    expect(deals.findOneAndUpdate).toHaveBeenCalledWith({ _id: recordId, status: 'pending' },
      expect.objectContaining({ $set: { status: 'confirmed', active: true } }),
      { returnDocument: 'after', runValidators: true });
    deals.findOne.mockResolvedValue({ ...deal, status: 'confirmed' });
    await expect(service.changeDeal(referrer.toString(), recordId.toString(), 'confirmed')).rejects.toThrow(ConflictException);
  });
  it('removes a reversed deal from active totals without deleting its history', async () => {
    deals.findOne.mockResolvedValue({ ...deal, status: 'confirmed' });
    deals.findOneAndUpdate.mockResolvedValue({ ...deal, status: 'reversed', active: false });
    await service.changeDeal(seller.toString(), recordId.toString(), 'reversed', 'Invoice was cancelled');
    expect(deals.findOneAndUpdate).toHaveBeenCalledWith({ _id: recordId, status: 'confirmed' },
      expect.objectContaining({ $set: { status: 'reversed', active: false }, $push: expect.any(Object) }),
      { returnDocument: 'after', runValidators: true });
  });
  it('returns only confirmed seller revenue in the private totals', async () => {
    meetings.countDocuments.mockResolvedValue(2); deals.countDocuments.mockResolvedValue(1);
    deals.aggregate.mockResolvedValue([{ total: 500000 }]);
    await expect(service.stats(seller.toString())).resolves.toEqual({ confirmedMeetings: 2,
      confirmedDeals: 1, confirmedAmountMinor: 500000, currency: 'INR' });
    expect(deals.aggregate).toHaveBeenCalledWith([{ $match: { sellerId: seller, status: 'confirmed' } },
      { $group: { _id: null, total: { $sum: '$amountMinor' } } }]);
  });
});
