import { DEFAULT_COMMERCE, periodEnd, quote } from '../../../src/modules/commerce/commerce.service';

describe('commerce terms', () => {
  it('calculates the approved monthly and discounted annual totals in minor units', () => {
    expect(quote(DEFAULT_COMMERCE, 'monthly')).toEqual({
      interval: 'monthly', subtotalMinor: 50000, taxMinor: 9000,
      totalMinor: 59000, currency: 'INR',
    });
    expect(quote(DEFAULT_COMMERCE, 'annual')).toEqual({
      interval: 'annual', subtotalMinor: 480000, taxMinor: 86400,
      totalMinor: 566400, currency: 'INR',
    });
  });

  it('keeps end-of-month renewals valid', () => {
    expect(periodEnd(new Date('2026-01-31T12:00:00Z'), 'monthly').toISOString())
      .toBe('2026-02-28T12:00:00.000Z');
  });
});
