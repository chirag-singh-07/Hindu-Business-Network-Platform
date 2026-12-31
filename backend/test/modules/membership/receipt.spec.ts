import { Types } from 'mongoose';
import { CommerceService } from '../../../src/modules/commerce/commerce.service';

describe('payment receipt access', () => {
  const owner = new Types.ObjectId();
  const orderId = new Types.ObjectId();
  const orders = { findOne: jest.fn() };
  const users = { findById: jest.fn() };
  const service = new CommerceService(
    {} as never, {} as never, {} as never, orders as never,
    {} as never, users as never, {} as never, {} as never, {} as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('scopes receipt lookup to the authenticated owner', async () => {
    orders.findOne.mockResolvedValue(null);
    await expect(service.receipt(String(owner), String(orderId))).rejects.toThrow('Payment not found');
    expect(orders.findOne).toHaveBeenCalledWith({ _id: orderId, userId: owner });
  });

  it('rejects an unpaid order', async () => {
    orders.findOne.mockResolvedValue({ _id: orderId, userId: owner, status: 'pending', paidAt: null });
    await expect(service.receipt(String(owner), String(orderId))).rejects.toThrow('completed payment');
  });

  it('creates a PDF from captured server amounts', async () => {
    orders.findOne.mockResolvedValue({ _id: orderId, userId: owner, status: 'paid',
      paidAt: new Date('2026-12-20T10:00:00Z'), interval: 'monthly', provider: 'razorpay',
      paymentId: 'pay_test', subtotalMinor: 50000, creditAppliedMinor: 0,
      taxPercent: 18, taxMinor: 9000, totalMinor: 59000 });
    users.findById.mockReturnValue({ select: () => ({ lean: async () => ({ email: 'demo@example.com' }) }) });
    const result = await service.receipt(String(owner), String(orderId));
    expect(result.filename).toBe(`HBN-${String(orderId).toUpperCase()}.pdf`);
    expect(result.data.subarray(0, 5).toString()).toBe('%PDF-');
  });
});
