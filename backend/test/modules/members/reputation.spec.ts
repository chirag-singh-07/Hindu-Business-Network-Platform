import { score, ratingBadges } from '../../../src/modules/community/reputation';

describe('reputation policy v1', () => {
  it('limits positive reviews and caps the total at 350', () => {
    const result = score(true, true, { count: 100, average: 5, positive: 100 });
    expect(result).toMatchObject({
      profile: 50,
      verification: 100,
      reviews: 200,
      total: 350,
      version: 1,
    });
    expect(result.badges).toEqual([
      'trusted',
      'top_rated',
      'profile_complete',
      'business_profile_reviewed',
    ]);
  });
  it('removes eligibility without leaving a residual balance', () => {
    expect(
      score(false, false, { count: 4, average: 2, positive: 0 }),
    ).toMatchObject({ total: 0, badges: [] });
  });
  it('applies thresholds without rounding or promoting small samples', () => {
    expect(ratingBadges({ count: 2, average: 5 })).toEqual([]);
    expect(ratingBadges({ count: 3, average: 4 })).toEqual(['trusted']);
    expect(ratingBadges({ count: 5, average: 4.49 })).toEqual(['trusted']);
    expect(ratingBadges({ count: 6, average: 4.5 })).toEqual([
      'trusted',
      'top_rated',
    ]);
  });
});
