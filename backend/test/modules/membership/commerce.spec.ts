import { CommerceService, DEFAULT_COMMERCE, periodEnd, quote, quoteWithCredit } from '../../../src/modules/commerce/commerce.service';

describe('commerce terms', () => {
  it('keeps supplier billing details out of the public catalog', async () => {
    const settings = { findOne: jest.fn().mockReturnValue({ lean: async () => ({
      ...DEFAULT_COMMERCE, supplierLegalName: 'Private Supplier', supplierAddress: 'Private Address',
      supplierGstin: '22AAAAA0000A1Z5', supplierSac: '999999',
    }) }) };
    const gateway = { name: 'razorpay', ready: () => false };
    const service = new CommerceService({} as never, settings as never, {} as never,
      {} as never, {} as never, {} as never, {} as never, {} as never, gateway as never);
    const catalog = await service.catalog();
    expect(JSON.stringify(catalog)).not.toContain('Private Supplier');
    expect(JSON.stringify(catalog)).not.toContain('Private Address');
    expect(JSON.stringify(catalog)).not.toContain('22AAAAA0000A1Z5');
  });
  it('does not expose taxable checkout without supplier tax details', async () => {
    const settings = { findOne: jest.fn().mockReturnValue({ lean: async () => ({
      ...DEFAULT_COMMERCE, checkoutEnabled: true,
    }) }) };
    const gateway = { name: 'razorpay', ready: () => true };
    const service = new CommerceService({} as never, settings as never, {} as never,
      {} as never, {} as never, {} as never, {} as never, {} as never, gateway as never);
    expect((await service.catalog()).checkoutAvailable).toBe(false);
  });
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
