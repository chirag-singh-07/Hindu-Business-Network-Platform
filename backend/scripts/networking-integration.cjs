const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { MongoMemoryReplSet } = require('mongodb-memory-server-core');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const { getConnectionToken } = require('@nestjs/mongoose');
const request = require('supertest');

async function check() {
  const repl = await MongoMemoryReplSet.create({ binary: { version: '8.0.12' }, replSet: { count: 1 } });
  let app;
  try {
    process.env.MONGODB_URI = repl.getUri('networking_acceptance');
    process.env.NODE_ENV = 'test';
    process.env.AUTH_ACCESS_TOKEN_SECRET = crypto.randomBytes(40).toString('hex');
    const { AppModule } = require('../dist/app.module');
    app = await NestFactory.create(AppModule, { logger: ['error'], abortOnError: false });
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    await app.listen(0, '127.0.0.1');
    const db = app.get(getConnectionToken());
    assert.equal(db.name, 'networking_acceptance');
    await Promise.all(Object.values(db.models).map((model) => model.init()));

    async function call(method, path, token, body, expected = 200, browser = false) {
      let req = request(app.getHttpServer())[method]('/api/v1/' + path);
      if (token) req = req.set('Authorization', 'Bearer ' + token);
      if (browser) req = req.set('X-Client-Type', 'browser');
      if (body) req = req.send(body);
      const res = await req;
      assert.equal(res.status, expected, `${method} ${path}: ${JSON.stringify(res.body)}`);
      return res.body;
    }

    const password = crypto.randomBytes(18).toString('hex');
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 67108864 });
    async function account(name, role = 'member') {
      const email = `${name}@example.org`;
      const user = await db.model('User').create({ email, role, status: 'active',
        passwordHash: ['scrypt', 32768, 8, 1, salt.toString('base64url'), hash.toString('base64url')].join('$') });
      if (role === 'member') await db.model('MemberProfile').create({
        userId: user._id, displayName: name, fullName: name, visibility: 'members',
      });
      const login = await call('post', role === 'member' ? 'auth/login' : 'auth/admin/login',
        null, { email, password }, 200, role !== 'member');
      return { id: String(user._id), token: login.accessToken };
    }

    const first = await account('networking-first');
    const second = await account('networking-second');
    const outsider = await account('networking-outsider');
    const staff = await account('networking-staff', 'admin');
    const leadInput = { recipientId: second.id, clientId: crypto.randomBytes(16).toString('hex'),
      title: 'Packaging supplier lead', summary: 'A regional buyer seeks a packaging supplier for a new order.' };
    await call('post', 'business-leads', first.token, leadInput, 404);
    const connection = await call('post', 'connections/requests', first.token,
      { targetUserId: second.id }, 201);
    await call('post', `connections/${connection.id}/accept`, second.token, null, 201);
    const lead = await call('post', 'business-leads', first.token, leadInput, 201);
    assert.equal((await call('post', 'business-leads', first.token, leadInput, 201)).id, lead.id);
    await call('get', `business-leads/${lead.id}`, outsider.token, null, 404);
    await call('patch', `business-leads/${lead.id}/status`, first.token,
      { status: 'accepted' }, 403);
    for (const status of ['accepted', 'contacted', 'won']) {
      await call('patch', `business-leads/${lead.id}/status`, second.token, { status });
    }
    assert.equal((await call('get', 'business-leads/stats', second.token)).wonReported, 1);
    const meeting = await call('post', 'networking/meetings', first.token, {
      peerId: second.id, clientId: crypto.randomBytes(16).toString('hex'),
      topic: 'Packaging supply discussion', happenedAt: new Date().toISOString(),
    }, 201);
    await call('patch', `networking/meetings/${meeting.id}/status`, first.token,
      { status: 'confirmed' }, 403);
    await call('patch', `networking/meetings/${meeting.id}/status`, second.token,
      { status: 'confirmed' });
    assert.equal((await call('get', 'networking/stats', first.token)).confirmedMeetings, 1);
    const deal = await call('post', 'networking/deals', second.token, {
      leadId: lead.id, clientId: crypto.randomBytes(16).toString('hex'),
      amountMinor: 125000, occurredAt: new Date().toISOString(),
    }, 201);
    assert.equal((await call('get', 'networking/deals', outsider.token)).items.length, 0);
    await call('patch', `networking/deals/${deal.id}/status`, second.token,
      { status: 'confirmed' }, 403);
    await call('patch', `networking/deals/${deal.id}/status`, first.token,
      { status: 'confirmed' });
    assert.equal((await call('get', 'networking/stats', second.token)).confirmedAmountMinor, 125000);
    assert.equal((await call('get', 'networking/stats', first.token)).confirmedAmountMinor, 0);
    await call('post', `networking/deals/${deal.id}/reverse`, second.token,
      { reason: 'Both members corrected this amount' }, 201);
    assert.equal((await call('get', 'networking/stats', second.token)).confirmedAmountMinor, 0);
    await call('get', 'admin/networking/deals', staff.token, null, 403);
    assert.equal((await call('get', 'admin/networking/deals', staff.token, null, 200, true)).items.length, 1);
    console.log('Lead, meeting and closed-business roles, privacy, totals and reversal passed');

    await call('get', 'admin/city-groups', first.token, null, 403, true);
    await call('get', 'admin/city-groups', staff.token, null, 403);
    const group = await call('post', 'admin/city-groups', staff.token, {
      slug: 'acceptance-city', title: 'Acceptance City', city: 'Jaipur', state: 'Rajasthan',
      description: 'Open city group for isolated integration acceptance.',
    }, 201, true);
    assert.equal(group.status, 'active');
    const startsAt = new Date(Date.now() + 26 * 60 * 60_000);
    const endsAt = new Date(startsAt.getTime() + 2 * 60 * 60_000);
    const event = await call('post', `admin/city-groups/${group.id}/events`, staff.token, {
      title: 'City business evening', description: 'An open networking evening for local businesses.',
      venue: 'Community hall', startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), capacity: 1,
    }, 201, true);
    await call('get', `city-groups/public/events/${event.id}`, null, null, 404);
    await call('patch', `admin/city-groups/events/${event.id}/status`, staff.token, { status: 'published' }, 200, true);
    assert.equal((await call('get', `city-groups/public/events/${event.id}`, null)).id, event.id);
    await call('post', `city-groups/events/${event.id}/rsvp`, null, null, 401);
    await call('post', `city-groups/events/${event.id}/rsvp`, first.token, null, 201);
    await call('post', `city-groups/events/${event.id}/rsvp`, first.token, null, 201);
    await call('post', `city-groups/events/${event.id}/rsvp`, second.token, null, 409);
    assert.equal((await db.model('CityGroupEvent').findById(event.id)).rsvpCount, 1);
    const report = await call('get', `admin/city-groups/${group.id}/report`, staff.token, null, 200, true);
    assert.equal(report.totalEvents, 1);
    assert.equal(report.going, 1);
    assert.equal((await call('post', `admin/city-groups/events/${event.id}/reminder`, staff.token, {}, 201, true)).notified, 1);
    assert.equal((await call('post', `admin/city-groups/events/${event.id}/reminder`, staff.token, {}, 201, true)).notified, 0);
    assert.equal((await call('get', 'notifications/inbox', first.token)).items.some(item => item.kind === 'event-reminder'), true);
    await call('patch', `admin/city-groups/events/${event.id}/status`, staff.token,
      { status: 'cancelled' }, 200, true);
    await call('get', `city-groups/public/events/${event.id}`, null, null, 404);
    const rsvps = await call('get', 'city-groups/me/rsvps', first.token);
    assert.equal(rsvps.items[0].event.status, 'cancelled');
    const firstInbox = await call('get', 'notifications/inbox', first.token);
    const cancellation = firstInbox.items.find((item) => item.kind === 'event-cancelled');
    assert.equal(cancellation.title, event.title);
    assert.equal(cancellation.seen, false);
    const secondInbox = await call('get', 'notifications/inbox', second.token);
    assert.equal(secondInbox.items.some((item) => item.kind === 'event-cancelled'), false);
    await call('put', `notifications/seen/${cancellation.id}`, first.token);
    assert.equal((await call('get', 'notifications/inbox', first.token)).items
      .find((item) => item.id === cancellation.id).seen, true);
    console.log('Event capacity, public projection, cancellation and owner notice passed');

    const submission = await call('post', 'education', first.token, {
      clientId: crypto.randomBytes(16).toString('hex'), title: 'Business leadership course',
      courseDate: new Date().toISOString().slice(0, 10), hours: 3,
    }, 201);
    assert.equal(submission.status, 'pending');
    assert.equal((await call('get', 'education/progress', first.token)).credits, 0);
    assert.equal((await call('get', 'education/me', second.token)).items.length, 0);
    await call('patch', `admin/education/${submission.id}/review`, first.token,
      { status: 'approved' }, 403, true);
    await call('patch', `admin/education/${submission.id}/review`, staff.token,
      { status: 'approved' }, 403);
    await call('patch', `admin/education/${submission.id}/review`, staff.token,
      { status: 'approved' }, 200, true);
    assert.equal((await call('get', 'education/progress', first.token)).credits, 3);
    assert.equal((await call('get', 'education/progress', second.token)).credits, 0);
    const approved = (await call('get', 'notifications/inbox', first.token)).items
      .find((item) => item.kind === 'education-approved');
    assert.equal(approved.title, submission.title);
    await call('patch', `admin/education/${submission.id}/review`, staff.token,
      { status: 'rejected', reason: 'Duplicate course attendance' }, 200, true);
    assert.equal((await call('get', 'education/progress', first.token)).credits, 0);
    const rejected = (await call('get', 'notifications/inbox', first.token)).items
      .find((item) => item.kind === 'education-rejected');
    assert.equal(rejected.title, submission.title);
    await call('patch', `admin/education/${submission.id}/review`, staff.token,
      { status: 'rejected', reason: 'Duplicate course attendance' }, 409, true);
    const storedNotices = await db.model('MemberNotice').find({});
    assert.equal(storedNotices.length, 4);
    assert.equal(storedNotices.every((notice) => String(notice.ownerId) === first.id), true);
    assert.equal(await db.model('MemberNotice').countDocuments({ ownerId: second.id }), 0);
    console.log('Education review, reversal, privacy and durable notices passed');
  } finally {
    if (app) await app.close();
    await repl.stop();
  }
}

check().catch((error) => { console.error(error); process.exitCode = 1; });
