import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Types, type Connection, type HydratedDocument, type Model } from 'mongoose';
import { CommerceSettings, CommerceChange, PaymentOrder } from './commerce.schema';
import { PAYMENT_PROVIDER, type PaymentProvider } from './payment-provider';
import type { CheckoutDto, CommerceSettingsDto, ConfirmPaymentDto, RefundDto } from './commerce.dto';
import { Subscription, SubscriptionStatus } from '../membership/schemas/subscription.schema';
import { MembershipTier, MembershipBillingInterval } from '../membership/schemas/membership-plan.schema';
import { PREMIUM_ENTITLEMENTS } from '../membership/membership.service';
import { User, UserRole, UserStatus } from '../identity/schemas/user.schema';
import { ReferralCredit } from './referral-credit.schema';
import { CommerceWebhookEvent } from './commerce-webhook.schema';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export const DEFAULT_COMMERCE = {
  revision: 0, monthlyAmountMinor: 50000, annualDiscountPercent: 20,
  taxPercent: 18, refundDays: 7, whatsappNumber: '', checkoutEnabled: false,
  supplierLegalName: '', supplierAddress: '', supplierGstin: '', supplierSac: '',
};
export function quote(settings: typeof DEFAULT_COMMERCE, interval: 'monthly' | 'annual') {
  const subtotalMinor = interval === 'annual'
    ? Math.round(settings.monthlyAmountMinor * 12 * (100 - settings.annualDiscountPercent) / 100)
    : settings.monthlyAmountMinor;
  const taxMinor = Math.round(subtotalMinor * settings.taxPercent / 100);
  return { interval, subtotalMinor, taxMinor, totalMinor: subtotalMinor + taxMinor, currency: 'INR' };
}
export function quoteWithCredit(settings: typeof DEFAULT_COMMERCE,
  interval: 'monthly' | 'annual', creditMinor: number) {
  const base = quote(settings, interval);
  const creditAppliedMinor = base.subtotalMinor >= creditMinor + 100 ? creditMinor : 0;
  const subtotalMinor = base.subtotalMinor - creditAppliedMinor;
  const taxMinor = Math.round(subtotalMinor * settings.taxPercent / 100);
  return { ...base, subtotalMinor, taxMinor, totalMinor: subtotalMinor + taxMinor, creditAppliedMinor };
}
function taxDetailsReady(settings: typeof DEFAULT_COMMERCE) {
  return settings.taxPercent === 0 || !!(settings.supplierLegalName && settings.supplierAddress &&
    settings.supplierGstin && settings.supplierSac);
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
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(ReferralCredit.name) private readonly credits: Model<ReferralCredit>,
    @InjectModel(CommerceWebhookEvent.name) private readonly webhookEvents: Model<CommerceWebhookEvent>,
    @Inject(PAYMENT_PROVIDER) private readonly gateway: PaymentProvider,
  ) {}

  private async config() {
    const row = await this.settings.findOne({ key: 'hbn' }).lean();
    return row ? {
      revision: row.revision, monthlyAmountMinor: row.monthlyAmountMinor,
      annualDiscountPercent: row.annualDiscountPercent, taxPercent: row.taxPercent,
      refundDays: row.refundDays, whatsappNumber: row.whatsappNumber,
      checkoutEnabled: row.checkoutEnabled,
      supplierLegalName: row.supplierLegalName ?? '', supplierAddress: row.supplierAddress ?? '',
      supplierGstin: row.supplierGstin ?? '', supplierSac: row.supplierSac ?? '',
    } : { ...DEFAULT_COMMERCE };
  }
  private catalogView(config: typeof DEFAULT_COMMERCE) {
    const publicConfig = {
      revision: config.revision, monthlyAmountMinor: config.monthlyAmountMinor,
      annualDiscountPercent: config.annualDiscountPercent, taxPercent: config.taxPercent,
      refundDays: config.refundDays, whatsappNumber: config.whatsappNumber,
      checkoutEnabled: config.checkoutEnabled,
    };
    return {
      ...publicConfig, provider: this.gateway.name,
      providerReady: this.gateway.ready(),
      checkoutAvailable: config.checkoutEnabled && this.gateway.ready() && taxDetailsReady(config),
      plans: [quote(config, 'monthly'), quote(config, 'annual')],
      entitlements: [...PREMIUM_ENTITLEMENTS],
    };
  }
  async catalog() { return this.catalogView(await this.config()); }
  async adminSettings() {
    const config = await this.config();
    return { ...this.catalogView(config), ...config };
  }
  async updateConfig(actor: string, dto: CommerceSettingsDto) {
    if (dto.checkoutEnabled && !this.gateway.ready())
      throw new BadRequestException('Configure payment credentials on the server before enabling checkout');
    try {
      await this.db.transaction(async session => {
        const current = await this.settings.findOne({ key: 'hbn' }).session(session);
        if ((current?.revision ?? 0) !== dto.revision)
          throw new ConflictException('Settings changed. Reload before saving.');
        const settings = {
          ...dto, revision: dto.revision + 1,
          supplierLegalName: dto.supplierLegalName?.trim() ?? current?.supplierLegalName ?? '',
          supplierAddress: dto.supplierAddress?.trim() ?? current?.supplierAddress ?? '',
          supplierGstin: dto.supplierGstin?.trim().toUpperCase() ?? current?.supplierGstin ?? '',
          supplierSac: dto.supplierSac?.trim() ?? current?.supplierSac ?? '',
        };
        if (settings.checkoutEnabled && !taxDetailsReady(settings))
          throw new BadRequestException('Complete supplier tax details before enabling taxable checkout');
        await this.settings.updateOne({ key: 'hbn' }, { $set: settings }, { upsert: true, session });
        await this.changes.create([{ actorId: id(actor), revision: settings.revision, settings }], { session });
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000)
        throw new ConflictException('Settings changed. Reload before saving.');
      throw error;
    }
    return this.adminSettings();
  }

  private view(order: PaymentOrder) {
    return {
      id: String(order._id), interval: order.interval, status: order.status,
      subtotalMinor: order.subtotalMinor, creditAppliedMinor: order.creditAppliedMinor ?? 0, taxMinor: order.taxMinor,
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
    if (!settings.checkoutEnabled || !this.gateway.ready() || !taxDetailsReady(settings))
      throw new ServiceUnavailableException('Paid membership is not available yet');
    if (settings.revision !== dto.settingsRevision)
      throw new ConflictException('Pricing changed. Review the current total before paying.');
    const amounts = quote(settings, dto.interval);
    let order: HydratedDocument<PaymentOrder>;
    try {
      order = await this.orders.create({
        userId: owner, requestKey: dto.requestKey,
        provider: this.gateway.name, status: 'creating',
        settingsRevision: settings.revision, ...amounts,
        taxPercent: settings.taxPercent, refundDays: settings.refundDays,
        supplierSnapshot: { legalName: settings.supplierLegalName, address: settings.supplierAddress,
          gstin: settings.supplierGstin, sac: settings.supplierSac },
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        const existing = await this.orders.findOne({ userId: owner, requestKey: dto.requestKey });
        if (existing) return this.view(existing);
      }
      throw error;
    }
    try {
      // One matured direct credit may reduce a subsequent renewal. A credit is
      // reserved before creating the provider order, so parallel checkouts cannot
      // spend the same reward twice.
      const previousPaid = await this.orders.exists({ userId: owner,
        status: { $in: ['paid', 'refund_requested', 'refunding'] } });
      if (previousPaid && amounts.subtotalMinor >= 10100) {
        await this.db.transaction(async session => {
          const credit = await this.credits.findOneAndUpdate({ referrerId: owner,
            status: 'pending', eligibleAt: { $lte: new Date() } },
          { $set: { status: 'reserved', appliedOrderId: order._id } },
          { sort: { eligibleAt: 1, _id: 1 }, new: true, session });
          if (!credit) return;
          const credited = quoteWithCredit(settings, dto.interval, credit.amountMinor);
          const { subtotalMinor, taxMinor, totalMinor, creditAppliedMinor } = credited;
          await this.orders.updateOne({ _id: order._id }, { $set: {
            subtotalMinor, taxMinor, totalMinor,
            creditAppliedMinor, referralCreditId: credit._id,
          } }, { session });
        });
        order = (await this.orders.findById(order._id))!;
      }
      const remote = await this.gateway.createOrder(order.totalMinor, String(order._id));
      order.providerOrderId = remote.id;
      order.status = 'pending';
      await order.save();
    } catch (error) {
      // No client receives an unpersisted gateway order. A timed-out create is
      // never automatically retried with the same purchase key.
      await this.orders.updateOne({ _id: order._id }, { $set: { status: 'failed' } });
      if (order.referralCreditId) await this.credits.updateOne({ _id: order.referralCreditId,
        status: 'reserved', appliedOrderId: order._id },
      { $set: { status: 'pending', appliedOrderId: null } });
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

  async receipt(userId: string, orderId: string) {
    const order = await this.orders.findOne({ _id: id(orderId), userId: id(userId) });
    if (!order) throw new NotFoundException('Payment not found');
    if (!order.paidAt || !['paid', 'refund_requested', 'refunding', 'refunded'].includes(order.status))
      throw new BadRequestException('A receipt is available only for a completed payment');
    const buyer = await this.users.findById(order.userId).select('email').lean();
    const number = `HBN-${String(order._id).toUpperCase()}`;
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([595, 842]);
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const blue = rgb(0.08, 0.27, 0.58);
    page.drawRectangle({ x: 0, y: 789, width: 595, height: 53, color: blue });
    page.drawText('HINDU BUSINESS NETWORK', { x: 42, y: 810, size: 16, font: bold, color: rgb(1, 1, 1) });
    const clean = (value: string) => value.replace(/[^\x20-\x7E]/g, ' ').slice(0, 85);
    const line = (label: string, value: string, y: number) => {
      page.drawText(label, { x: 42, y, size: 10, font: regular, color: rgb(.4, .45, .53) });
      page.drawText(clean(value), { x: 190, y, size: 10, font: bold, color: rgb(.1, .16, .25) });
    };
    page.drawText('Payment receipt', { x: 42, y: 750, size: 22, font: bold, color: blue });
    page.drawText('This is a payment record, not a GST tax invoice.', { x: 42, y: 726, size: 10, font: regular });
    line('Receipt number', number, 680);
    line('Paid on', order.paidAt.toISOString().slice(0, 10), 656);
    line('Current member email', buyer?.email ?? '', 632);
    line('Membership', `HBN Premium - ${order.interval}`, 608);
    line('Provider', order.provider, 584);
    line('Payment reference', order.paymentId ?? '', 560);
    line('Plan amount', `INR ${(order.subtotalMinor + (order.creditAppliedMinor ?? 0)) / 100}`, 510);
    if (order.creditAppliedMinor) line('Referral credit', `INR ${order.creditAppliedMinor / 100}`, 486);
    line(`Tax charged (${order.taxPercent}%)`, `INR ${order.taxMinor / 100}`, 462);
    line('Total paid', `INR ${order.totalMinor / 100}`, 426);
    line('Payment status', order.status.replaceAll('_', ' '), 390);
    if (order.status === 'refunded') line('Refund reference', order.refundId ?? '', 366);
    page.drawText('Keep this receipt with your payment records.', { x: 42, y: 70, size: 10, font: regular });
    return { filename: `${number}.pdf`, data: Buffer.from(await pdf.save()) };
  }

  async synchronize(userId: string, orderId: string, expectedPaymentId?: string) {
    const order = await this.orders.findOne({ _id: id(orderId), userId: id(userId) });
    if (!order) throw new NotFoundException('Payment not found');
    if (order.status !== 'pending' || !order.providerOrderId) return this.view(order);
    if (order.provider !== this.gateway.name)
      throw new ServiceUnavailableException('This payment provider needs reconciliation');
    const payments = await this.gateway.payments(order.providerOrderId);
    const paid = payments.find(p => (!expectedPaymentId || p.id === expectedPaymentId) && p.order_id === order.providerOrderId &&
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
      if (current.referralCreditId) await this.credits.updateOne({ _id: current.referralCreditId,
        status: 'reserved', appliedOrderId: current._id }, { $set: { status: 'redeemed' } }, { session });
      const buyer = await this.users.findById(current.userId).select('+referredBy').session(session);
      if (buyer?.referredBy && buyer.role === UserRole.Member && buyer.status === UserStatus.Active) {
        const referrer = await this.users.exists({ _id: buyer.referredBy, role: UserRole.Member,
          status: UserStatus.Active }).session(session);
        if (referrer) {
          const eligibleAt = new Date(now.getTime() + current.refundDays * 86400000);
          const existing = await this.credits.findOne({ referredUserId: current.userId }).session(session);
          if (!existing) await this.credits.create([{ referrerId: buyer.referredBy,
            referredUserId: current.userId, sourceOrderId: current._id,
            amountMinor: 10000, eligibleAt, status: 'pending' }], { session });
          else if (existing.status === 'revoked') await this.credits.updateOne({ _id: existing._id,
            status: 'revoked' }, { $set: { sourceOrderId: current._id, eligibleAt,
              status: 'pending', appliedOrderId: null } }, { session });
        }
      }
    });
    return this.view((await this.orders.findById(order._id))!);
  }

  async confirm(userId: string, orderId: string, dto: ConfirmPaymentDto) {
    const order = await this.orders.findOne({ _id: id(orderId), userId: id(userId) });
    if (!order) throw new NotFoundException('Payment not found');
    if (!order.providerOrderId || order.provider !== this.gateway.name)
      throw new BadRequestException('Checkout order is unavailable');
    if (!this.gateway.verifyCheckout(order.providerOrderId, dto.paymentId, dto.signature))
      throw new ForbiddenException('Invalid checkout confirmation');
    const result = await this.synchronize(userId, orderId, dto.paymentId);
    if (result.status === 'paid' && (await this.orders.findById(order._id))?.paymentId !== dto.paymentId)
      throw new ConflictException('A different payment was recorded for this order');
    return result;
  }

  async webhook(rawBody: Buffer | undefined, signature: string | undefined, eventId: string | undefined,
    payload: { event?: unknown; payload?: { payment?: { entity?: { order_id?: unknown } }; order?: { entity?: { id?: unknown } } } }) {
    if (!rawBody || !signature || !this.gateway.verifyWebhook(rawBody, signature))
      throw new ForbiddenException('Invalid payment webhook');
    if (!eventId || !/^[A-Za-z0-9_-]{4,120}$/.test(eventId))
      throw new BadRequestException('Invalid webhook event ID');
    if (await this.webhookEvents.exists({ eventId })) return { received: true };
    const eventType = payload.event;
    if (eventType !== 'payment.captured' && eventType !== 'order.paid') return { received: true };
    const providerOrderId = eventType === 'payment.captured'
      ? payload.payload?.payment?.entity?.order_id : payload.payload?.order?.entity?.id;
    if (typeof providerOrderId !== 'string' || !/^order_[A-Za-z0-9]+$/.test(providerOrderId))
      throw new BadRequestException('Invalid webhook order');
    const order = await this.orders.findOne({ providerOrderId });
    if (!order) return { received: true };
    const result = await this.synchronize(String(order.userId), String(order._id));
    if (result.status !== 'paid') throw new ServiceUnavailableException('Captured payment is not reconciled yet');
    try { await this.webhookEvents.create({ eventId, eventType, providerOrderId }); }
    catch (error) { if ((error as { code?: number }).code !== 11000) throw error; }
    return { received: true };
  }

  async requestRefund(userId: string, orderId: string, dto: RefundDto) {
    const order = await this.orders.findOne({ _id: id(orderId), userId: id(userId) });
    if (!order) throw new NotFoundException('Payment not found');
    if (['refund_requested', 'refunding', 'refunded'].includes(order.status)) return this.view(order);
    if (order.status !== 'paid' || !order.paidAt)
      throw new BadRequestException('Only completed payments can be refunded');
    if (Date.now() > order.paidAt.getTime() + order.refundDays * 86400000)
      throw new BadRequestException('The refund window for this payment has ended');
    await this.db.transaction(async session => {
      const updated = await this.orders.updateOne({ _id: order._id, status: 'paid' }, {
        $set: { status: 'refund_requested', refundRequestedAt: new Date(), refundReason: dto.reason.trim() },
      }, { session });
      if (updated.modifiedCount) await this.credits.updateOne({ sourceOrderId: order._id,
        status: 'pending' }, { $set: { status: 'revoked' } }, { session });
    });
    return this.view((await this.orders.findById(order._id))!);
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
        if (current.referralCreditId) await this.credits.updateOne({ _id: current.referralCreditId,
          status: 'redeemed', appliedOrderId: current._id },
        { $set: { status: 'pending', appliedOrderId: null } }, { session });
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
  async adminReferralSummary() {
    const now = new Date();
    const [pending, available, reserved, redeemed, revoked] = await Promise.all([
      this.credits.countDocuments({ status: 'pending', eligibleAt: { $gt: now } }),
      this.credits.countDocuments({ status: 'pending', eligibleAt: { $lte: now } }),
      this.credits.countDocuments({ status: 'reserved' }),
      this.credits.countDocuments({ status: 'redeemed' }),
      this.credits.countDocuments({ status: 'revoked' }),
    ]);
    return { pending, available, reserved, redeemed, revoked, creditPerReferralMinor: 10000 };
  }
  async adminReferralCredits(before?: string) {
    const rows = await this.credits.find(before ? { _id: { $lt: id(before) } } : {})
      .sort({ _id: -1 }).limit(21);
    return { items: rows.slice(0, 20).map(row => ({
      id: String(row._id), referrerId: String(row.referrerId),
      referredUserId: String(row.referredUserId), sourceOrderId: String(row.sourceOrderId),
      appliedOrderId: row.appliedOrderId ? String(row.appliedOrderId) : null,
      amountMinor: row.amountMinor, status: row.status, eligibleAt: row.eligibleAt,
    })), nextCursor: rows.length > 20 ? String(rows[19]!._id) : null };
  }
}
