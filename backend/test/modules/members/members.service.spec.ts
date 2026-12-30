import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { UserRole, UserStatus } from '../../../src/modules/identity/schemas/user.schema';
import { MembersService } from '../../../src/modules/members/members.service';
import { MemberProfileVisibility } from '../../../src/modules/members/schemas/member-profile.schema';
import { BusinessProfileVisibility } from '../../../src/modules/members/schemas/business-profile.schema';

describe('MembersService peer profile visibility', () => {
  const userId = new Types.ObjectId();
  const memberProfiles = { findOne: jest.fn() };
  const businessProfiles = { findOne: jest.fn() };
  const users = { exists: jest.fn() };
  const blocks = { exists: jest.fn() };
  const membership = { getCurrentMembership: jest.fn() };
  const service = new MembersService(
    memberProfiles as never,
    businessProfiles as never,
    users as never,
    {} as never,
    blocks as never,
    membership as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    blocks.exists.mockResolvedValue(null);
    membership.getCurrentMembership.mockResolvedValue({ tier: 'free' });
  });

  it('hides a member profile when its owner is not active', async () => {
    users.exists.mockResolvedValue(null);
    memberProfiles.findOne.mockResolvedValue({
      userId,
      visibility: MemberProfileVisibility.Members,
    });

    await expect(service.getMemberProfile(userId.toString())).rejects.toThrow(
      NotFoundException,
    );
    expect(users.exists).toHaveBeenCalledWith({
      _id: userId,
      role: UserRole.Member,
      status: UserStatus.Active,
    });
  });

  it('hides a business profile when its owner is not active', async () => {
    users.exists.mockResolvedValue(null);
    memberProfiles.findOne.mockResolvedValue({
      visibility: MemberProfileVisibility.Members,
    });
    businessProfiles.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        visibility: MemberProfileVisibility.Members,
      }),
    });

    await expect(service.getBusinessProfile(userId.toString())).rejects.toThrow(
      NotFoundException,
    );
    expect(users.exists).toHaveBeenCalledWith({
      _id: userId,
      role: UserRole.Member,
      status: UserStatus.Active,
    });
  });

  it('keeps full name out of an active member peer view', async () => {
    users.exists.mockResolvedValue({ _id: userId });
    memberProfiles.findOne.mockResolvedValue({
      userId,
      fullName: 'Private Full Name',
      displayName: 'Public Name',
      headline: 'Builder',
      bio: 'A public biography',
      city: 'Jaipur',
      state: 'Rajasthan',
      countryCode: 'IN',
      visibility: MemberProfileVisibility.Members,
      locationVisibility: 'private',
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    });

    const view = await service.getMemberProfile(userId.toString());
    expect(view).toMatchObject({ userId: userId.toString(), displayName: 'Public Name' });
    expect(view).not.toHaveProperty('fullName');
    expect(view).not.toHaveProperty('city');
    expect(view.membershipBadge).toBeNull();
    membership.getCurrentMembership.mockResolvedValue({ tier: 'premium' });
    await expect(service.getMemberProfile(userId.toString())).resolves.toMatchObject({ membershipBadge: 'premium' });
  });

  it('looks up a business picture by the signed-in owner only', async () => {
    const select = jest.fn().mockResolvedValue(null);
    businessProfiles.findOne.mockReturnValue({ select });

    await expect(service.getOwnBusinessLogo(userId.toString())).rejects.toThrow(
      NotFoundException,
    );
    expect(businessProfiles.findOne).toHaveBeenCalledWith({ userId });
    expect(select).toHaveBeenCalledWith('+logoFileName');
  });

  it('refuses a blocked peer business picture before reading its profile', async () => {
    blocks.exists.mockResolvedValue({ _id: new Types.ObjectId() });
    await expect(
      service.getPeerBusinessLogo(new Types.ObjectId().toString(), userId.toString()),
    ).rejects.toThrow(NotFoundException);
    expect(businessProfiles.findOne).not.toHaveBeenCalled();
  });

  it('refuses a private peer business picture', async () => {
    users.exists.mockResolvedValue({ _id: userId });
    memberProfiles.findOne.mockResolvedValue({ visibility: MemberProfileVisibility.Members });
    businessProfiles.findOne.mockReturnValue({
      select: jest.fn().mockResolvedValue({ visibility: BusinessProfileVisibility.Private }),
    });
    await expect(
      service.getPeerBusinessLogo(new Types.ObjectId().toString(), userId.toString()),
    ).rejects.toThrow(NotFoundException);
    expect(businessProfiles.findOne).toHaveBeenCalledTimes(1);
  });

  it('shares a business link identifier only for a public listing', async () => {
    const businessId = new Types.ObjectId();
    const select = jest.fn();
    businessProfiles.findOne.mockReturnValue({ select });
    select.mockResolvedValue({
      _id: businessId,
      userId,
      visibility: BusinessProfileVisibility.Public,
    });
    const publicView = await service.getOwnBusinessProfile(userId.toString());
    expect(publicView?.publicBusinessId).toBe(businessId.toString());

    select.mockResolvedValue({
      _id: businessId,
      userId,
      visibility: BusinessProfileVisibility.Members,
    });
    const privateView = await service.getOwnBusinessProfile(userId.toString());
    expect(privateView?.publicBusinessId).toBeNull();
  });
});
