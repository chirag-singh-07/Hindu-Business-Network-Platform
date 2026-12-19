import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Types, type Connection, type Model } from 'mongoose';
import { CommerceSettings, CommerceChange, PaymentOrder } from './commerce.schema';
import { PAYMENT_PROVIDER, type PaymentProvider } from './payment-provider';
import type { CheckoutDto, CommerceSettingsDto, RefundDto } from './commerce.dto';
import { Subscription, SubscriptionStatus } from '../membership/schemas/subscription.schema';
import { MembershipTier, MembershipBillingInterval } from '../membership/schemas/membership-plan.schema';
import { PREMIUM_ENTITLEMENTS } from '../membership/membership.service';

export const DEFAULT_COMMERCE = {
  revision: 0, monthlyAmountMinor: 50000, annualDiscountPercent: 20,
  taxPercent: 18, refundDays: 7, whatsappNumber: '', checkoutEnabled: false,
};
export function quote(settings: typeof DEFAULT_COMMERCE, interval: 'monthly' | 'annual') {
  const subtotalMinor = interval === 'annual'
    ? Math.round(settings.monthlyAmountMinor * 12 * (100 - settings.annualDiscountPercent) / 100)
    : settings.monthlyAmountMinor;
  const taxMinor = Math.round(subtotalMinor * settings.taxPercent / 100);
  return { interval, subtotalMinor, taxMinor, totalMinor: subtotalMinor + taxMinor, currency: 'INR' };
}
export function periodEnd(start: Date, interval: string): Date {
  const result = new Date(start);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + (interval === 'annual' ? 12 : 1));
  const last = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, last));
  return result;
}
function id(value: string) {
  if (!/^[a-fA-F0-9]{24}$/.test(value)) throw new BadRequestException('Invalid record');
  return new Types.ObjectId(value);
}

@Injectable()
export class CommerceService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    @InjectModel(CommerceSettings.name) private readonly settings: Model<CommerceSettings>,
    @InjectModel(CommerceChange.name) private readonly changes: Model<CommerceChange>,
    @InjectModel(PaymentOrder.name) private readonly orders: Model<PaymentOrder>,
    @InjectModel(Subscription.name) private readonly subscriptions: Model<Subscription>,
    @Inject(PAYMENT_PROVIDER) private readonly gateway: PaymentProvider,
  ) {}

  private async config() {
    const row = await this.settings.findOne({ key: 'hbn' }).lean();
    return row ? {
      revision: row.revision, monthlyAmountMinor: row.monthlyAmountMinor,
      annualDiscountPercent: row.annualDiscountPercent, taxPercent: row.taxPercent,
      refundDays: row.refundDays, whatsappNumber: row.whatsappNumber,
      checkoutEnabled: row.checkoutEnabled,
    } : { ...DEFAULT_COMMERCE };
  }
  async catalog() {
    const config = await this.config();
    return {
      ...config, provider: this.gateway.name,
      checkoutAvailable: config.checkoutEnabled && this.gateway.ready(),
      plans: [quote(config, 'monthly'), quote(config, 'annual')],
      entitlements: [...PREMIUM_ENTITLEMENTS],
    };
  }
  async updateConfig(actor: string, dto: CommerceSettingsDto) {
    if (dto.checkoutEnabled && !this.gateway.ready())
      throw new BadRequestException('Configure payment credentials on the server before enabling checkout');
    try {
      await this.db.transaction(async session => {
        const current = await this.settings.findOne({ key: 'hbn' }).session(session);
        if ((current?.revision ?? 0) !== dto.revision)
          throw new ConflictException('Settings changed. Reload before saving.');
        const settings = { ...dto, revision: dto.revision + 1 };
        await this.settings.updateOne({ key: 'hbn' }, { $set: settings }, { upsert: true, session });
        await this.changes.create([{ actorId: id(actor), revision: settings.revision, settings }], { session });
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new ConflictException('Settings changed. Reload before saving.');
      throw error;
    }
    return this.catalog();
  }

  private view(order: PaymentOrder) {
    return {
      id: String(order._id), interval: order.interval, status: order.status,
      subtotalMinor: order.subtotalMinor, taxMinor: order.taxMinor,
      totalMinor: order.totalMinor, taxPercent: order.taxPercent, currency: 'INR',
      refundDays: order.refundDays, paidAt: order.paidAt,
      refundRequestedAt: order.refundRequestedAt, createdAt: order.createdAt,
      receiptNumber: order.paidAt ? 'HBN-' + String(order._id).toUpperCase() : null,
      provider: order.provider, providerOrderId: order.providerOrderId,
      publicKey: order.status === 'pending' ? this.gateway.publicKey() : null,
    };
  }

  async checkout(userId: string, dto: CheckoutDto) {
    const owner = id(userId);
    const previous = await this.orders.findOne({ userId: owner, requestKey: dto.requestKey });
    if (previous) return this.view(previous);
    const settings = await this.config();
    if (!settings.checkoutEnabled || !this.gateway.ready())
      throw new ServiceUnavailableException('Paid membership is not available yet');
    if (settings.revision !== dto.settingsRevision)
      throw new ConflictException('Pricing changed. Review the current total before paying.');
    const amounts = quote(settings, dto.interval);
    let order;
    try {
      order = await this.orders.create({
        userId: owner, requestKey: dto.requestKey,
        provider: this.gateway.name, status: 'creating',
        settingsRevision: settings.revision, ...amounts,
        taxPercent: settings.taxPercent, refundDays: settings.refundDays,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        const existing = await this.orders.findOne({ userId: owner, requestKey: dto.requestKey });
        if (existing) return this.view(existing);
      }
      throw error;
    }
    try {
      const remote = await this.gateway.createOrder(order.totalMinor, String(order._id));
      order.providerOrderId = remote.id;
      order.status = 'pending';
      await order.save();
    } catch (error) {
      // No client receives an unpersisted gateway order. A timed-out create is
      // never automatically retried with the same purchase key.
      await this.orders.updateOne({ _id: order._id }, { $set: { status: 'failed' } });
      throw error;
    }
    return this.view(order);
  }

  async list(userId: string, before?: string) {
    const rows = await this.orders.find({
      userId: id(userId), ...(before ? { _id: { $lt: id(before) } } : {}),
    }).sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => this.view(row)),
      nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }

  async synchronize(userId: string, orderId: string) {
    const order = await this.orders.findOne({ _id: id(orderId), userId: id(userId) });
    if (!order) throw new NotFoundException('Payment not found');
    if (order.status !== 'pending' || !order.providerOrderId) return this.view(order);
    if (order.provider !== this.gateway.name)
      throw new ServiceUnavailableException('This payment provider needs reconciliation');
    const payments = await this.gateway.payments(order.providerOrderId);
    const paid = payments.find(p => p.order_id === order.providerOrderId &&
      p.status === 'captured' && p.captured === true && p.amount === order.totalMinor &&
      p.currency === 'INR' && p.amount_refunded === 0);
    if (!paid) return this.view(order);
    await this.db.transaction(async session => {
      const current = await this.orders.findOne({ _id: order._id }).session(session);
      if (!current || current.status !== 'pending') return;
      const now = new Date();
      // A stable per-member subscription document serializes simultaneous
      // purchases. Every captured order extends its period exactly once.
      const membership = await this.subscriptions.findById(current.userId).session(session);
      const start = membership?.status === SubscriptionStatus.Active && membership.currentPeriodEnd > now
        ? membership.currentPeriodEnd : now;
      const snapshot = {
        code: 'premium', version: current.settingsRevision + 1,
        displayName: 'HBN Premium', tier: MembershipTier.Premium,
        entitlements: [...PREMIUM_ENTITLEMENTS],
        priceAmountMinor: current.subtotalMinor, currencyCode: 'INR',
        billingInterval: current.interval === 'annual'
          ? MembershipBillingInterval.Annual : MembershipBillingInterval.Monthly,
      };
      await this.subscriptions.updateOne({ _id: current.userId }, {
        $set: {
          userId: current.userId, status: SubscriptionStatus.Active,
          planSnapshot: snapshot, currentPeriodStart: membership?.currentPeriodStart ?? now,
          currentPeriodEnd: periodEnd(start, current.interval), cancelledAt: null,
        },
      }, { upsert: true, session });
      await this.orders.updateOne({ _id: current._id }, {
        $set: { status: 'paid', paymentId: paid.id, paidAt: now },
      }, { session });
    });
    return this.view((await this.orders.findById(order._id))!);
  }

  async requestRefund(userId: string, orderId: string, dto: RefundDto) {
    const order = await this.orders.findOne({ _id: id(orderId), userId: id(userId) });
    if (!order) throw new NotFoundException('Payment not found');
    if (['refund_requested', 'refunding', 'refunded'].includes(order.status)) return this.view(order);
    if (order.status !== 'paid' || !order.paidAt)
      throw new BadRequestException('Only completed payments can be refunded');
    if (Date.now() > order.paidAt.getTime() + order.refundDays * 86400000)
      throw new BadRequestException('The refund window for this payment has ended');
    const updated = await this.orders.findOneAndUpdate({ _id: order._id, status: 'paid' }, {
      $set: { status: 'refund_requested', refundRequestedAt: new Date(), refundReason: dto.reason.trim() },
    }, { new: true });
    return this.view(updated ?? order);
  }

  async processRefund(actor: string, orderId: string) {
    const order = await this.orders.findById(id(orderId));
    if (!order) throw new NotFoundException('Payment not found');
    if (order.status === 'refunded') return this.view(order);
    if (!['refund_requested', 'refunding'].includes(order.status) || !order.paymentId)
      throw new BadRequestException('A member refund request is required');
    if (order.provider !== this.gateway.name)
      throw new ServiceUnavailableException('Original payment provider is required');
    await this.orders.updateOne({ _id: order._id, status: 'refund_requested' }, {
      $set: { status: 'refunding', refundActorId: id(actor) },
    });
    // A stable key and identical payload make timeout retries safe at Razorpay.
    const refund = order.refundId
      ? await this.gateway.refundStatus(order.refundId)
      : await this.gateway.refund(order.paymentId, order.totalMinor, 'hbn-' + orderId);
    if (refund.payment_id !== order.paymentId || refund.amount !== order.totalMinor || refund.currency !== 'INR')
      throw new ServiceUnavailableException('Refund requires provider reconciliation');
    await this.orders.updateOne({ _id: order._id }, { $set: { refundId: refund.id } });
    if (refund.status === 'processed') {
      await this.db.transaction(async session => {
        const current = await this.orders.findById(order._id).session(session);
        if (!current || current.status === 'refunded') return;
        await this.orders.updateOne({ _id: order._id }, { $set: { status: 'refunded' } }, { session });
        const retained = await this.orders.find({
          userId: order.userId, status: { $in: ['paid', 'refund_requested', 'refunding'] },
        }).sort({ paidAt: 1, _id: 1 }).session(session);
        let end: Date | null = null;
        let first: Date | null = null;
        for (const purchase of retained) {
          if (!purchase.paidAt) continue;
          first ??= purchase.paidAt;
          const start: Date = end && end > purchase.paidAt ? end : purchase.paidAt;
          end = periodEnd(start, purchase.interval);
        }
        await this.subscriptions.updateOne({ _id: order.userId }, { $set: {
          status: end && end > new Date() ? SubscriptionStatus.Active : SubscriptionStatus.Refunded,
          ...(end ? { currentPeriodEnd: end, currentPeriodStart: first } : {}),
          cancelledAt: end && end > new Date() ? null : new Date(),
        } }, { session });
      });
    }
    return this.view((await this.orders.findById(order._id))!);
  }

  async adminPayments(before?: string) {
    const rows = await this.orders.find(before ? { _id: { $lt: id(before) } } : {}).sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => ({
      ...this.view(row), userId: String(row.userId),
      paymentId: row.paymentId, refundReason: row.refundReason,
    })), nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }
}
