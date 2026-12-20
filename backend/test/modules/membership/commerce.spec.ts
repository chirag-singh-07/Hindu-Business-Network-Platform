import { DEFAULT_COMMERCE, periodEnd, quote, quoteWithCredit } from '../../../src/modules/commerce/commerce.service';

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
  it('applies the ₹100 renewal credit before tax without reducing tax rates', () => {
    expect(quoteWithCredit(DEFAULT_COMMERCE, 'monthly', 10000)).toMatchObject({
      subtotalMinor: 40000, creditAppliedMinor: 10000, taxMinor: 7200, totalMinor: 47200,
    });
    expect(quoteWithCredit({ ...DEFAULT_COMMERCE, monthlyAmountMinor: 10000 }, 'monthly', 10000).creditAppliedMinor).toBe(0);
  });
});
