import { MembershipService } from '../../../src/modules/membership/membership.service';
import { MembershipTier } from '../../../src/modules/membership/schemas/membership-plan.schema';
import { SubscriptionStatus } from '../../../src/modules/membership/schemas/subscription.schema';

describe('membership badge', () => {
  const subscriptions = { findOne: jest.fn() };
  const service = new MembershipService({} as never, subscriptions as never);

  function rows(active: object | null, latest: object | null) {
    subscriptions.findOne.mockReturnValueOnce({ sort: async () => active });
    subscriptions.findOne.mockReturnValueOnce({ sort: async () => latest });
  }

  beforeEach(() => jest.clearAllMocks());

  it('shows Premium only for an active in-period subscription', async () => {
    const active = {
      status: SubscriptionStatus.Active,
      currentPeriodEnd: new Date(Date.now() + 86400000),
      planSnapshot: { code: 'premium', version: 1, tier: MembershipTier.Premium, entitlements: ['chat.send'] },
    };
    rows(active, active);
    await expect(service.getCurrentMembership('650000000000000000000001')).resolves.toMatchObject({
      tier: 'premium', badge: 'premium', entitlements: ['chat.send'],
    });
  });

  it('removes the badge after expiry even when the stored status is still active', async () => {
    rows(null, {
      status: SubscriptionStatus.Active,
      currentPeriodEnd: new Date(Date.now() - 86400000),
      planSnapshot: { code: 'premium', version: 1, tier: MembershipTier.Premium, entitlements: ['chat.send'] },
    });
    await expect(service.getCurrentMembership('650000000000000000000001')).resolves.toMatchObject({
      tier: 'free', badge: null, subscriptionStatus: 'expired', entitlements: [],
    });
  });
});
