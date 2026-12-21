import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { CommunityService } from '../../../src/modules/community/community.service';
import { MemberProfileVisibility } from '../../../src/modules/members/schemas/member-profile.schema';

describe('peer profile statistics', () => {
  const posts = { countDocuments: jest.fn() };
  const users = { exists: jest.fn() };
  const profiles = { exists: jest.fn(), collection: { name: 'member_profiles' } };
  const follows = { aggregate: jest.fn() };
  const blocks = { exists: jest.fn(), find: jest.fn() };
  const service = new CommunityService(
    {} as never,
    posts as never,
    {} as never,
    users as never,
    profiles as never,
    follows as never,
    blocks as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );
  const viewer = new Types.ObjectId().toString();
  const peer = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
    users.exists.mockResolvedValue({ _id: peer });
    profiles.exists.mockResolvedValue({ _id: peer });
    blocks.exists.mockResolvedValue(null);
  });

  it('does not expose counts for a hidden profile', async () => {
    profiles.exists.mockResolvedValue(null);
    await expect(service.peerStats(viewer, peer)).rejects.toThrow(NotFoundException);
    expect(profiles.exists).toHaveBeenCalledWith({
      userId: new Types.ObjectId(peer),
      visibility: MemberProfileVisibility.Members,
    });
    expect(follows.aggregate).not.toHaveBeenCalled();
  });

  it('does not expose counts across a block', async () => {
    blocks.exists.mockResolvedValue({ _id: new Types.ObjectId() });
    await expect(service.peerStats(viewer, peer)).rejects.toThrow(NotFoundException);
    expect(follows.aggregate).not.toHaveBeenCalled();
  });

  it('returns visible peer counts without private reputation data', async () => {
    blocks.find.mockReturnValue({
      select: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue([]) }),
    });
    follows.aggregate.mockResolvedValue([{ n: 3 }]);
    posts.countDocuments.mockResolvedValue(2);
    await expect(service.peerStats(viewer, peer)).resolves.toEqual({
      followers: 3,
      following: 3,
      posts: 2,
    });
  });
});
