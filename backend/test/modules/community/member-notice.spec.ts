import { Types } from 'mongoose';
import { CommunityService } from '../../../src/modules/community/community.service';

describe('member service notices in the activity inbox', () => {
  it('uses a stable period key for a renewal notice and leaves it owner-scoped', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-20T12:00:00Z'));
    try {
      const owner = new Types.ObjectId();
      const subscription = { _id: owner, currentPeriodEnd: new Date('2026-12-25T12:00:00Z') };
      const preferences = { findOne: jest.fn().mockReturnValue({ lean: async () => ({
        connections: false, reviews: false, messages: false, seenThrough: null,
      }) }) };
      const blocks = { find: jest.fn().mockReturnValue({ select: () => ({ lean: async () => [] }) }) };
      const notices = { updateOne: jest.fn().mockResolvedValue({}),
        find: jest.fn().mockReturnValue({ select: () => ({ sort: () => ({ limit: async () => [] }) }) }) };
      const subscriptions = { findOne: jest.fn().mockReturnValue({ select: () => ({ lean: async () => subscription }) }) };
      const service = new CommunityService(
        {} as never, {} as never, {} as never, {} as never, {} as never,
        {} as never, blocks as never, {} as never, {} as never, {} as never,
        preferences as never, {} as never, {} as never, undefined, notices as never,
        subscriptions as never,
      );
      await service.alerts(String(owner), { limit: 20 });
      await service.alerts(String(owner), { limit: 20 });
      const first = notices.updateOne.mock.calls[0]![0] as { ownerId: Types.ObjectId; kind: string; relatedId: Types.ObjectId };
      const second = notices.updateOne.mock.calls[1]![0] as typeof first;
      expect(first.ownerId).toEqual(owner);
      expect(first.kind).toBe('membership-renewal-week');
      expect(first.relatedId).toEqual(second.relatedId);
      expect(notices.updateOne.mock.calls[0]![2]).toEqual({ upsert: true });
      expect(notices.find).toHaveBeenCalledWith(expect.objectContaining({ $or: expect.arrayContaining([
        expect.objectContaining({ periodEnd: subscription.currentPeriodEnd }),
      ]) }));
    } finally { jest.useRealTimers(); }
  });
  it('returns an event cancellation with its own unread notification ID', async () => {
    const owner = new Types.ObjectId();
    const noticeId = new Types.ObjectId();
    const preferences = { findOne: jest.fn().mockReturnValue({ lean: async () => ({
      connections: false, reviews: false, messages: false, seenThrough: null,
    }) }) };
    const blocks = { find: jest.fn().mockReturnValue({ select: () => ({ lean: async () => [] }) }) };
    const notices = { find: jest.fn().mockReturnValue({ select: () => ({ sort: () => ({ limit: async () => [{
      _id: noticeId, ownerId: owner, kind: 'event-cancelled', title: 'City business evening', createdAt: new Date(),
    }] }) }) }) };
    const service = new CommunityService(
      {} as never, {} as never, {} as never, {} as never, {} as never,
      {} as never, blocks as never, {} as never, {} as never, {} as never,
      preferences as never, {} as never, {} as never, undefined, notices as never,
    );
    const page = await service.alerts(String(owner), { limit: 20 });
    expect(notices.find).toHaveBeenCalledWith(expect.objectContaining({ ownerId: owner }));
    expect(page.items).toEqual([expect.objectContaining({ id: String(noticeId),
      kind: 'event-cancelled', title: 'City business evening', seen: false })]);
  });
});
