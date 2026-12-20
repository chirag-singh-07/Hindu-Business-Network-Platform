const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { MongoMemoryReplSet } = require('mongodb-memory-server-core');
const { NestFactory } = require('@nestjs/core');
const { getConnectionToken } = require('@nestjs/mongoose');
const request = require('supertest');

async function run() {
  const repl = await MongoMemoryReplSet.create({ binary: { version: '8.0.12' }, replSet: { count: 1 } });
  let app;
  try {
    process.env.MONGODB_URI = repl.getUri('commerce_isolated');
    process.env.NODE_ENV = 'test';
    process.env.AUTH_ACCESS_TOKEN_SECRET = crypto.randomBytes(40).toString('hex');
    const { AppModule } = require('../dist/app.module');
    const { CommerceService } = require('../dist/modules/commerce/commerce.service');
    const { MembersService } = require('../dist/modules/members/members.service');
    const { AuthService } = require('../dist/modules/identity/auth.service');
    const { PAYMENT_PROVIDER } = require('../dist/modules/commerce/payment-provider');
    app = await NestFactory.create(AppModule, { logger: ['error'], abortOnError: false });
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');
    const db = app.get(getConnectionToken());
    await Promise.all(Object.values(db.models).map(model => model.init()));
    const users = db.model('User');
    const referrer = await users.create({ email: 'referrer@example.org', passwordHash: 'isolated-only', role: 'member', status: 'active' });
    const referred = await users.create({ email: 'referred@example.org', passwordHash: 'isolated-only', role: 'member', status: 'active', referredBy: referrer._id });
    const gateway = app.get(PAYMENT_PROVIDER);
    gateway.ready = () => true;
    gateway.publicKey = () => 'rzp_test_isolated';
    gateway.createOrder = async (_amount, receipt) => ({ id: 'order_' + receipt });
    gateway.payments = async providerOrderId => {
      const order = await db.model('PaymentOrder').findOne({ providerOrderId });
      return order ? [{ id: 'pay_' + order.id, order_id: providerOrderId,
        status: 'captured', captured: true, amount: order.totalMinor,
        currency: 'INR', amount_refunded: 0 }] : [];
    };
    gateway.verifyCheckout = () => true;
    const commerce = app.get(CommerceService);
    const members = app.get(MembersService);
    const settings = await commerce.updateConfig(referrer.id, {
      revision: 0, monthlyAmountMinor: 50000, annualDiscountPercent: 20,
      taxPercent: 18, refundDays: 0, whatsappNumber: '', checkoutEnabled: true,
    });
    assert.equal(settings.checkoutAvailable, true);
    const first = await commerce.checkout(referrer.id, {
      interval: 'monthly', requestKey: 'first-purchase-test', settingsRevision: 1,
    });
    assert.equal((await commerce.synchronize(referrer.id, first.id)).status, 'paid');
    const source = await commerce.checkout(referred.id, {
      interval: 'monthly', requestKey: 'referred-payment-test', settingsRevision: 1,
    });
    assert.equal((await commerce.confirm(referred.id, source.id, {
      paymentId: 'pay_' + source.id, signature: 'a'.repeat(64),
    })).status, 'paid');
    assert.equal(await db.model('ReferralCredit').countDocuments({ referrerId: referrer._id }), 1);
    const dashboard = await members.getReferralDashboard(referrer.id);
    assert.equal(dashboard.rewards.availableCredits, 1,
      JSON.stringify({ dashboard: dashboard.rewards, referrerId: referrer.id,
        credits: await db.model('ReferralCredit').find().lean(), now: new Date() }));
    const token = (await app.get(AuthService).createSession(referrer)).accessToken;
    const route = await request(app.getHttpServer()).get('/api/v1/referrals/me')
      .set('Authorization', 'Bearer ' + token);
    assert.equal(route.status, 200);
    assert.equal(route.body.rewards.availableCredits, 1);
    const renewal = await commerce.checkout(referrer.id, {
      interval: 'monthly', requestKey: 'second-purchase-test', settingsRevision: 1,
    });
    assert.equal(renewal.creditAppliedMinor, 10000);
    assert.equal(renewal.taxMinor, 7200);
    assert.equal(renewal.totalMinor, 47200);
    assert.equal((await commerce.synchronize(referrer.id, renewal.id)).status, 'paid');
    assert.equal((await members.getReferralDashboard(referrer.id)).rewards.redeemedCredits, 1);
    console.log('Captured membership, direct credit eligibility, tax, redemption passed');
  } finally {
    if (app) await app.close();
    await repl.stop();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
