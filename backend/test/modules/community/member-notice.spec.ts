import { Types } from 'mongoose';
import { CommunityService } from '../../../src/modules/community/community.service';

describe('member service notices in the activity inbox', () => {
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
    expect(notices.find).toHaveBeenCalledWith({ ownerId: owner });
    expect(page.items).toEqual([expect.objectContaining({ id: String(noticeId),
      kind: 'event-cancelled', title: 'City business evening', seen: false })]);
  });
});
