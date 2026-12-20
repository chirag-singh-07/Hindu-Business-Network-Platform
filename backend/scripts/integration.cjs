const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { MongoMemoryReplSet } = require('mongodb-memory-server-core');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const request = require('supertest');
const { getConnectionToken } = require('@nestjs/mongoose');
async function check() {
  const repl = await MongoMemoryReplSet.create({
    binary: { version: '8.0.12' },
    replSet: { count: 1 },
  });
  let app;
  try {
    process.env.MONGODB_URI = repl.getUri('isolated');
    process.env.NODE_ENV = 'test';
    process.env.AUTH_ACCESS_TOKEN_SECRET = crypto
      .randomBytes(40)
      .toString('hex');
    const { AppModule } = require('../dist/app.module');
    app = await NestFactory.create(AppModule, {
      logger: ['error'],
      abortOnError: false,
    });
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    const { attachLive } = require('../dist/modules/community/live');
    attachLive(app, 'api/v1', []);
    await app.listen(0, '127.0.0.1');
    const db = app.get(getConnectionToken());
    assert.equal(db.name, 'isolated');
    await Promise.all(Object.values(db.models).map((m) => m.init()));
    const call = async (
      method,
      path,
      auth,
      body,
      status = 200,
      headers = {},
    ) => {
      let req = request(app.getHttpServer())
        [method]('/api/v1/' + path)
        .set(headers);
      if (auth) req.set('Authorization', 'Bearer ' + auth);
      if (body) req.send(body);
      const res = await req;
      if (res.status !== status)
        throw Error(
          method +
            ' ' +
            path +
            ' expected ' +
            status +
            ' got ' +
            res.status +
            ' ' +
            JSON.stringify(res.body.message),
        );
      return res;
    };
    const password = crypto.randomBytes(18).toString('hex');
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(password, salt, 64, {
      N: 32768,
      r: 8,
      p: 1,
      maxmem: 67108864,
    });
    const browser = { 'X-Client-Type': 'browser' };
    async function account(name, role = 'member', visibility = 'members') {
      const email = name + '@example.org';
      const u = await db.model('User').create({
        email,
        role,
        status: 'active',
        passwordHash: [
          'scrypt',
          32768,
          8,
          1,
          salt.toString('base64url'),
          hash.toString('base64url'),
        ].join('$'),
      });
      if (role === 'member')
        await db.model('MemberProfile').create({
          userId: u._id,
          displayName: name,
          fullName: name,
          visibility,
        });
      const login = await call(
        'post',
        role === 'member' ? 'auth/login' : 'auth/admin/login',
        null,
        { email, password },
        200,
        role === 'member' ? { 'X-Client-Type': 'mobile' } : browser,
      );
      return {
        id: u.id,
        token: login.body.accessToken,
        refresh: login.body.refreshToken,
        email,
      };
    }
    await call('get', 'health', null);
    await call('get', 'membership/plans', null);
    const a = await account('alpha'),
      b = await account('beta'),
      c = await account('hidden', 'member', 'private'),
      admin = await account('staff', 'admin'),
      owner = await account('owner', 'super_admin');
    const requirement = (await call('post', 'requirements', a.token, {
      kind: 'buy', title: 'Bulk cotton packaging',
      description: 'Looking for a reliable supplier of bulk cotton packaging in Jaipur.',
      city: 'Jaipur', state: 'Rajasthan',
    }, 201)).body;
    await call('post', 'requirements', a.token, {
      kind: 'sell', title: '          ', description: '                         ',
      city: 'Jaipur', state: 'Rajasthan',
    }, 400);
    assert.equal(requirement.status, 'pending');
    assert.equal((await call('get', 'requirements/public', null)).body.items.length, 0);
    await call('get', 'requirements/public/' + requirement.id, null, null, 404);
    await call('get', 'admin/requirements', a.token, null, 403, browser);
    await call('post', 'admin/requirements/' + requirement.id + '/review', admin.token,
      { decision: 'approved', reason: 'Relevant business opportunity' }, 403);
    await call('post', 'admin/requirements/' + requirement.id + '/review', admin.token,
      { decision: 'approved', reason: 'Relevant business opportunity' }, 201, browser);
    const publicRequirement = (await call('get', 'requirements/public/' + requirement.id, null)).body;
    assert.equal(publicRequirement.title, requirement.title);
    assert.equal(publicRequirement.ownerId, undefined);
    await call('post', 'requirements/' + requirement.id + '/responses', null,
      { message: 'We can supply this.' }, 401);
    await call('post', 'requirements/' + requirement.id + '/responses', a.token,
      { message: 'We can supply this.' }, 403);
    await call('post', 'requirements/' + requirement.id + '/responses', b.token,
      { message: 'We can supply this material in Jaipur.' }, 201);
    await call('get', 'requirements/' + requirement.id + '/responses', b.token, null, 404);
    assert.equal((await call('get', 'requirements/' + requirement.id + '/responses', a.token)).body.items.length, 1);
    await call('patch', 'requirements/' + requirement.id + '/close', b.token, null, 404);
    await call('patch', 'requirements/' + requirement.id + '/close', a.token);
    await call('get', 'requirements/public/' + requirement.id, null, null, 404);
    console.log('Requirement moderation, public projection, owner and response access passed');
    const { WebSocket } = require('ws');
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(
        'ws://127.0.0.1:' + app.getHttpServer().address().port + '/api/v1/live',
      );
      const timeout = setTimeout(() => {
        ws.terminate();
        reject(Error('Socket timeout'));
      }, 10000);
      ws.once('open', () => ws.send('Bearer ' + a.token));
      ws.once('error', reject);
      ws.once('message', (data) => {
        clearTimeout(timeout);
        ws.close();
        if (JSON.parse(String(data)).type === 'ready') resolve();
        else reject(Error('Expected ready'));
      });
    });
    const login = await call(
      'post',
      'auth/login',
      null,
      { email: b.email, password },
      200,
      browser,
    );
    assert.ok(!login.body.refreshToken);
    const cookie = login.headers['set-cookie']
      .map((c) => c.split(';')[0])
      .join('; ');
    const scoped = { ...browser, Cookie: cookie, 'X-Session-Scope': 'member' };
    await call('post', 'auth/refresh', null, {}, 403, scoped);
    await call('post', 'auth/refresh', null, {}, 200, {
      ...scoped,
      'X-CSRF-Token': login.headers['x-csrf-token'],
    });
    const rotated = await call('post', 'auth/refresh', null, {
      refreshToken: c.refresh,
    });
    await call('get', 'auth/me', c.token, null, 401);
    await call('get', 'auth/me', rotated.body.accessToken);
    console.log(
      'Browser CSRF, mobile token rotation, session revocation passed',
    );
    await call('get', 'directory', admin.token, null, 403);
    const listing = (await call('get', 'directory?q=be', a.token)).body;
    assert.deepEqual(
      listing.items.map((r) => r.userId),
      [b.id],
    );
    assert.equal(
      (await call('get', 'directory', a.token)).body.items.length,
      1,
    );
    await call('get', 'directory?limit=10000', a.token, null, 400);
    await call('get', 'admin/overview', a.token, null, 403, browser);
    await call('get', 'admin/overview', admin.token, null, 403);
    const overview = (
      await call(
        'get',
        'admin/overview?days=7',
        admin.token,
        null,
        200,
        browser,
      )
    ).body;
    assert.equal(overview.memberStats.total, 3);
    await db.model('BusinessProfile').create({
      userId: a.id,
      businessName: 'Fixture Studio',
      industry: 'Design',
      businessType: 'service_based',
      verificationStatus: 'pending',
      logoFileName: crypto.randomUUID() + '.png',
      contactEmail: 'private@example.org',
    });
    await call('get', 'admin/businesses', a.token, null, 403, browser);
    await call('get', 'admin/businesses', admin.token, null, 403);
    await call(
      'get',
      'admin/businesses?status=invalid',
      admin.token,
      null,
      400,
      browser,
    );
    const listingPage = (
      await call(
        'get',
        'admin/businesses?q=studio&status=pending',
        admin.token,
        null,
        200,
        browser,
      )
    ).body;
    assert.equal(listingPage.counts.pending, 1);
    assert.equal(listingPage.items[0].name, 'Fixture Studio');
    assert.ok(!('contactEmail' in listingPage.items[0]));
    assert.equal(
      (await call('get', 'admin/overview', admin.token, null, 200, browser))
        .body.businessStats.pending,
      1,
    );
    assert.equal(
      (
        await call(
          'get',
          'admin/members?q=alpha',
          admin.token,
          null,
          200,
          browser,
        )
      ).body.total,
      1,
    );
    await call('get', 'admin/audit', admin.token, null, 403, browser);
    await call('get', 'admin/reports', admin.token, null, 403, browser);
    assert.equal(overview.memberRegistrations.length, 7);
    await call('get', 'admin/members?page=1', admin.token, null, 200, browser);
    await call('get', 'admin/members/cursor', admin.token, null, 200, browser);
    await call(
      'delete',
      'admin/members/' + b.id,
      admin.token,
      null,
      403,
      browser,
    );
    await call('get', 'notifications', a.token);
    const memberProfile = await call(
      'get',
      'members/' + b.id + '/profile',
      a.token,
    );
    assert.ok(!('phone' in memberProfile.body));
    const post = (
      await call(
        'post',
        'posts',
        a.token,
        { content: 'Integration example', visibility: 'members' },
        201,
      )
    ).body;
    await call('get', 'posts/public/' + post.id, null, null, 404);
    await call('get', 'posts/' + post.id, b.token);
    assert.equal(
      (await call('get', 'membership/me', a.token)).body.tier,
      'free',
    );
    const staffGet = async (route, status = 200) =>
      (await call('get', 'admin/' + route, admin.token, null, status, browser))
        .body;
    for (const route of [
      'messaging',
      'reviews',
      'ad-drafts',
      'members/' + a.id + '/entitlements',
      'posts',
      'posts/' + post.id + '/comments',
    ]) {
      await call('get', 'admin/' + route, a.token, null, 403, browser);
      await call('get', 'admin/' + route, admin.token, null, 403);
    }
    await staffGet('messaging?days=8', 400);
    await staffGet('members/' + owner.id + '/entitlements', 404);
    assert.equal(
      (await staffGet('members/' + a.id + '/entitlements')).tier,
      'free',
    );
    await staffGet('posts/' + post.id + '/comments', 404);
    const publicPost = (
      await call(
        'post',
        'posts',
        a.token,
        { content: 'Public fixture [test]', visibility: 'public' },
        201,
      )
    ).body;
    await call(
      'post',
      'posts/' + publicPost.id + '/comments',
      b.token,
      { content: 'Reply' },
      201,
    );
    await call(
      'post',
      'posts/' + publicPost.id + '/reaction',
      b.token,
      null,
      201,
    );
    const followPath = 'following/' + b.id;
    await call('put', 'following/' + c.id, a.token, null, 404);
    await call('get', 'followers', admin.token, null, 403);
    await call('put', followPath, a.token);
    await call('put', followPath, a.token);
    assert.equal(
      (await call('get', 'followers', b.token)).body.items.length,
      1,
    );
    assert.equal(
      (await call('get', 'directory', a.token)).body.items[0].following,
      true,
    );
    await call('delete', followPath, a.token);
    assert.equal(
      (await call('get', 'following', a.token)).body.items.length,
      0,
    );
    await call('put', followPath, a.token);
    const activity = (await call('get', 'posts/feed', b.token)).body.items.find(
      (p) => p.id === publicPost.id,
    );
    assert.equal(activity.authorName, 'alpha');
    assert.equal(activity.likes, 1);
    assert.equal(activity.comments, 1);
    assert.equal(activity.liked, true);
    const feed = await staffGet('posts?q=%5Btest%5D');
    assert.equal(feed.total, 1);
    assert.equal(feed.membersOnly, 1);
    assert.equal(feed.items[0].comments, 1);
    assert.equal(feed.items[0].likes, 1);
    assert.ok(!('authorId' in feed.items[0]));
    assert.equal(
      (await staffGet('posts/' + publicPost.id + '/comments')).items[0].content,
      'Reply',
    );
    const path = 'conversations/' + b.id + '/messages';
    const msg = { clientId: crypto.randomUUID(), text: 'Sample' };
    await call('post', path, a.token, msg, 404);
    const link = (
      await call(
        'post',
        'connections/requests',
        a.token,
        { targetUserId: b.id },
        201,
      )
    ).body;
    await call(
      'post',
      'connections/' + link.id + '/accept',
      b.token,
      null,
      201,
    );
    await call('post', path, a.token, msg, 403);
    for (const user of [a, b])
      await db.model('Subscription').create({
        userId: user.id,
        status: 'active',
        currentPeriodStart: new Date(Date.now() - 60000),
        currentPeriodEnd: new Date(Date.now() + 3600000),
        planSnapshot: {
          code: 'test',
          tier: 'premium',
          entitlements: ['chat.send'],
          displayName: 'Test',
          version: 1,
          billingInterval: 'monthly',
          priceAmountMinor: 0,
          currencyCode: 'INR',
        },
      });
    const sent = (await call('post', path, a.token, msg, 201)).body;
    assert.equal(
      sent.id,
      (await call('post', path, a.token, msg, 201)).body.id,
    );
    assert.equal((await call('get', path, a.token)).body.items.length, 1);
    assert.equal(
      (await call('get', 'conversations', b.token)).body.items[0].unread,
      1,
    );
    await call('put', 'messages/' + sent.id + '/read', a.token, null, 404);
    await call('put', 'messages/' + sent.id + '/read', b.token);
    const receipt = await staffGet('messaging?days=7');
    assert.equal(receipt.daily.length, 7);
    assert.equal(receipt.daily.at(-1).sent, 1);
    assert.equal(receipt.daily.at(-1).delivered, 1);
    assert.equal(receipt.daily.at(-1).read, 1);
    assert.ok(!JSON.stringify(receipt).includes(msg.text));
    assert.deepEqual(
      (await staffGet('members/' + a.id + '/entitlements')).entitlements,
      ['chat.send'],
    );
    const dashboard = await staffGet('overview?days=7');
    assert.deepEqual(dashboard.messaging, receipt);
    assert.deepEqual(dashboard.memberships, {
      premium: 2,
      chat: 2,
      filters: 0,
      contacts: 0,
    });
    assert.deepEqual(dashboard.engagement.daily.at(-1), {
      date: dashboard.generatedAt.slice(0, 10),
      posts: 1,
      membersOnly: 1,
      comments: 1,
      likes: 1,
    });
    assert.equal(dashboard.engagement.daily.length, 7);
    assert.ok(!JSON.stringify(dashboard).includes('Public fixture'));
    assert.ok(!JSON.stringify(dashboard).includes(msg.text));
    const subscriptions = db.model('Subscription');
    const snapshot = (
      await subscriptions.findOne({ userId: a.id })
    ).planSnapshot.toObject();
    for (const [userId, start, end] of [
      [c.id, -72, -1],
      [c.id, 1, 72],
      [a.id, -1, 2],
      [admin.id, -1, 2],
    ]) {
      await subscriptions.create({
        userId,
        status: 'active',
        currentPeriodStart: new Date(Date.now() + start * 3600000),
        currentPeriodEnd: new Date(Date.now() + end * 3600000),
        planSnapshot: {
          ...snapshot,
          entitlements: ['contact.view.premium', 'directory.advanced_filters'],
        },
      });
    }
    assert.deepEqual((await staffGet('overview')).memberships, {
      premium: 2,
      chat: 1,
      filters: 1,
      contacts: 1,
    });
    // The later-ending snapshot wins for both dashboard and member reads.
    assert.deepEqual(
      (await staffGet('members/' + a.id + '/entitlements')).entitlements,
      ['contact.view.premium', 'directory.advanced_filters'],
    );
    await call('get', path, a.token, null, 403);
    // End the temporary overlapping plan before exercising normal chat again.
    await subscriptions.updateOne(
      {
        userId: a.id,
        'planSnapshot.entitlements': 'directory.advanced_filters',
      },
      { $set: { status: 'cancelled' } },
    );
    await require('./member-integration.cjs')({call,app,a,b,c,owner,admin,browser,publicPost,sent,path,db});
    const report = (
      await call(
        'post',
        'reports',
        b.token,
        { targetId: sent.id, kind: 'message', reason: 'test' },
        201,
      )
    ).body;
    await call(
      'get',
      'admin/reports/' + report.id,
      admin.token,
      null,
      403,
      browser,
    );
    assert.equal(
      (
        await call(
          'get',
          'admin/reports/' + report.id,
          owner.token,
          null,
          200,
          browser,
        )
      ).body.text,
      msg.text,
    );
    await call(
      'patch',
      'admin/reports/' + report.id,
      owner.token,
      { action: 'remove', reason: 'test' },
      200,
      browser,
    );
    assert.equal((await call('get', path, a.token)).body.items[0].text, null);
    console.log(
      'Discovery, permissions, chat entitlement, receipts and case review passed',
    );
    assert.equal(
      (await call('get', 'admin/reports', owner.token, null, 200, browser)).body
        .items.length,
      0,
    );
    assert.equal((await staffGet('messaging')).daily.at(-1).sent, 0);
    const review = { rating: 4, text: 'Test' };
    await call('post', 'reviews/' + b.id, a.token, review, 201);
    await call('post', 'reviews/' + b.id, a.token, review, 409);
    assert.equal(
      (await call('get', 'reviews/' + b.id, b.token)).body.average,
      4,
    );
    const draft = (
      await call(
        'post',
        'ads/drafts',
        a.token,
        { title: 'test', copy: 'test', url: 'https://example.org' },
        201,
      )
    ).body;
    await call(
      'delete',
      'admin/ad-drafts/mine/' + draft.id,
      owner.token,
      null,
      404,
      browser,
    );
    await call(
      'delete',
      'admin/posts/' + post.id,
      owner.token,
      null,
      404,
      browser,
    );
    const ratings = await staffGet('reviews');
    assert.deepEqual(ratings.daily.at(-1).ratings, [0, 0, 0, 1, 0]);
    const advertising = await staffGet('ad-drafts');
    const refreshed = await staffGet('overview');
    assert.deepEqual(refreshed.adDrafts, advertising);
    assert.deepEqual(refreshed.reviews, ratings);
    assert.equal(refreshed.messaging.daily.at(-1).sent, 0);
    assert.equal(
      (await staffGet('overview?days=90')).engagement.daily.length,
      90,
    );
    await staffGet('overview?days=31', 400);
    assert.equal(advertising.total, 1);
    assert.equal(advertising.daily.at(-1).created, 1);
    assert.ok(!JSON.stringify(advertising).includes('example.org'));
    console.log(
      'Staff receipt, post engagement, review, entitlement and draft projections passed',
    );
    await call('delete', 'ads/drafts/' + draft.id, b.token, null, 404);
    await call('put', 'blocks/' + a.id, b.token);
    assert.equal(
      (await call('get', 'posts/' + publicPost.id + '/likes', a.token)).body
        .items.length,
      0,
    );
    assert.equal(
      (await call('get', 'posts/' + publicPost.id, b.token)).body.authorName,
      undefined,
    );
    await call('put', followPath, a.token, null, 404);
    assert.equal(
      (await call('get', 'following', a.token)).body.items.length,
      0,
    );
    await call('get', 'members/' + a.id + '/profile', b.token, null, 404);
    await call('get', path, a.token, null, 404);
    await call(
      'post',
      'connections/requests',
      a.token,
      { targetUserId: b.id },
      404,
    );
    await call(
      'delete',
      'admin/members/' + a.id,
      owner.token,
      null,
      200,
      browser,
    );
    await call('get', 'auth/me', a.token, null, 401);
    assert.equal(
      (await call('get', 'admin/members', owner.token, null, 200, browser)).body
        .total,
      2,
    );
    assert.equal(
      (await call('get', 'admin/audit', owner.token, null, 200, browser)).body
        .items.length,
      3,
    );
    const afterDeletion = await staffGet('overview');
    assert.equal(afterDeletion.memberships.premium, 1);
    assert.equal(afterDeletion.adDrafts.total, 0);
    assert.equal(afterDeletion.engagement.daily.at(-1).likes, 0);
    assert.equal(afterDeletion.engagement.daily.at(-1).comments, 0);
    console.log(
      'Overview windows, public activity, plan snapshots and aggregate privacy passed',
    );
    const {
      EmailDeliveryService,
    } = require('../dist/modules/identity/email-delivery.service');
    let otp;
    app.get(EmailDeliveryService).sendCode = async (_email, _kind, code) => {
      otp = code;
    };
    const email = 'signup@example.org';
    const manage = async (
      method,
      path,
      body = null,
      status = method === 'post' ? 201 : 200,
    ) =>
      (await call(method, 'admin/' + path, owner.token, body, status, browser))
        .body;
    const entry = { email, firstName: 'New', lastName: 'Member' };
    await call('post', 'admin/members', admin.token, entry, 403, browser);
    await call('post', 'admin/members', owner.token, entry, 403);
    await manage('post', 'members', { ...entry, role: 'super_admin' }, 400);
    const pending = await manage('post', 'members', entry);
    await manage('post', 'members', entry, 409);
    await manage('post', 'members/' + pending.id + '/reviews', review, 404);
    await call('post', 'auth/verify-email/resend', null, { email }, 202);
    assert.equal(otp, undefined);
    const postRecord = await manage('post', 'posts', {
      content: 'Staff update',
    });
    const postPath = 'posts/' + postRecord.id;
    const exposed = (await call('get', 'posts/public/' + postRecord.id)).body;
    assert.equal(exposed.staffAuthored, true);
    assert.equal(exposed.authorId, 'hbn');
    const thread = postPath + '/comments';
    const reply = await manage('post', thread, { content: 'Staff reply' });
    assert.equal((await staffGet(thread)).items[0].staffAuthored, true);
    await manage('delete', thread + '/' + reply.id);
    assert.equal((await staffGet(thread)).items.length, 0);
    await manage('post', thread, { content: 'Another reply' });
    await manage('delete', postPath);
    await staffGet(thread, 404);
    await manage('delete', postPath, null, 404);
    const records = 'reviews/records';
    const memberReviews = 'members/' + b.id + '/reviews';
    const staffReview = await manage('post', memberReviews, review);
    await manage('post', memberReviews, review, 409);
    await staffGet(records, 403);
    const meta = (await manage('get', records)).items[0];
    assert.equal(meta.id, staffReview.id);
    assert.equal(meta.text, undefined);
    assert.equal(
      (await manage('get', records + '/' + meta.id)).text,
      review.text,
    );
    const reputation = (await call('get', 'reviews/' + b.id, b.token)).body;
    assert.equal(reputation.items[0].staffAuthored, true);
    assert.equal(reputation.average, null);
    assert.deepEqual(
      (await staffGet('reviews')).daily.at(-1).ratings,
      [0, 0, 0, 0, 0],
    );
    await manage('delete', records + '/' + meta.id);
    await manage('get', records + '/' + meta.id, null, 404);
    const mine = 'ad-drafts/mine';
    const saved = await manage('post', mine, {
      title: 'Draft',
      copy: 'Copy',
      url: 'https://example.org',
    });
    assert.equal((await manage('get', mine)).items[0].id, saved.id);
    await manage('delete', mine + '/' + saved.id);
    assert.equal((await manage('get', mine)).items.length, 0);
    assert.ok(
      (await manage('get', 'audit')).items.some(
        (r) => r.action === 'review.viewed',
      ),
    );
    console.log('Super-admin management, roles, privacy and audit passed');

    await call(
      'post',
      'auth/register',
      null,
      {
        email,
        password,
        firstName: 'Example',
        lastName: 'Account',
        phone: '+12025550123',
        addressLine1: 'Test',
        city: 'Test',
        state: 'Test',
        postalCode: '12345',
        countryCode: 'US',
        termsAccepted: true,
      },
      202,
    );
    const verified = (
      await call('post', 'auth/verify-email', null, { email, code: otp })
    ).body;
    await call('post', 'auth/verify-email', null, { email, code: otp }, 400);
    await call(
      'post',
      'members/me/profile',
      verified.accessToken,
      { fullName: 'Example Account', displayName: 'Example' },
      201,
    );
    await call('post', 'auth/logout', null, {
      refreshToken: verified.refreshToken,
    });
    await call('get', 'auth/me', verified.accessToken, null, 401);
    await call('post', 'auth/password/forgot', null, { email }, 202);
    const reset = {
      email,
      code: otp,
      newPassword: crypto.randomBytes(24).toString('hex'),
    };
    await call('post', 'auth/password/reset', null, reset);
    await call('post', 'auth/password/reset', null, reset, 400);
    await call('post', 'auth/login', null, {
      email,
      password: reset.newPassword,
    });
    console.log(
      'Health, profiles, membership, post visibility, registration, verification and logout passed',
    );
    // Insert a full set after the overview fixtures so chart totals stay deterministic.
    const authorId = new db.base.Types.ObjectId(b.id);
    const batch = await db.model('Post').insertMany(
      Array.from({ length: 23 }, (_, i) => ({
        content: 'Page ' + i,
        authorId,
        visibility: i % 2 ? 'public' : 'members',
      })),
    );
    const fetchBatch = async (cursor) =>
      (
        await call(
          'get',
          'posts/feed?limit=10' + (cursor ? '&cursor=' + cursor : ''),
          b.token,
        )
      ).body;
    const first = await fetchBatch();
    const newest = (
      await call(
        'post',
        'posts',
        b.token,
        { content: 'Newer', visibility: 'public' },
        201,
      )
    ).body;
    const second = await fetchBatch(first.nextCursor);
    const lastPage = await fetchBatch(second.nextCursor);
    assert.deepEqual(
      [first.items.length, second.items.length, lastPage.items.length],
      [10, 10, 3],
    );
    assert.equal(lastPage.nextCursor, null);
    assert.deepEqual(
      [...first.items, ...second.items, ...lastPage.items].map((p) => p.id),
      batch.map((p) => p.id).reverse(),
    );
    const detailPath = 'posts/' + newest.id;
    await call('get', 'posts/public/' + batch[0].id, null, null, 404);
    await call('get', detailPath + '/likes', null, null, 401);
    await call('get', detailPath + '/likes', admin.token, null, 403);
    const privateMember = await account('private-liker', 'member', 'private');
    for (const token of [b.token, privateMember.token])
      await call('post', detailPath + '/reaction', token, null, 201);
    const detail = (await call('get', detailPath, b.token)).body;
    assert.equal(detail.likes, 2);
    assert.equal(detail.liked, true);
    const preview = (await call('get', 'posts/public/' + newest.id)).body;
    assert.equal(preview.likes, 2);
    assert(!('liked' in preview));
    assert(!('authorName' in preview));
    const visible = (await call('get', detailPath + '/likes', b.token)).body;
    assert.deepEqual(visible.items, [{ userId: b.id, displayName: 'beta' }]);
    await call('delete', detailPath + '/reaction', b.token);
    assert.equal((await call('get', detailPath, b.token)).body.liked, false);
    await call('delete', detailPath, privateMember.token, null, 404);
    await call('delete', detailPath, b.token);
    await call('get', detailPath + '/likes', b.token, null, 404);
    console.log(
      'Feed 10/10/3, cursor continuity, shared counts and private likes passed',
    );
    const sharp = require('sharp');
    const sample = await sharp({
      create: { width: 64, height: 48, channels: 3, background: 'orange' },
    })
      .png()
      .withMetadata()
      .toBuffer();
    const upload = (data, visibility) =>
      request(app.getHttpServer())
        .post('/api/v1/posts')
        .set('Authorization', 'Bearer ' + b.token)
        .field('content', 'Photo')
        .field('visibility', visibility)
        .attach('image', data, 'sample.png');
    await upload(Buffer.from('fake'), 'public').expect(400);
    await upload(Buffer.alloc(5242881), 'public').expect(413);
    for (const visibility of ['members', 'public']) {
      const { body } = await upload(sample, visibility).expect(201);
      assert.deepEqual(body.image, { width: 64, height: 48 });
      const photo = 'posts/' + body.id + '/image';
      const previewPath = 'posts/public/' + body.id + '/image';
      await call('get', photo, null, null, 401);
      await call(
        'get',
        previewPath,
        null,
        null,
        visibility === 'members' ? 404 : 200,
      );
      const response = await call('get', photo, privateMember.token);
      assert.match(response.headers['cache-control'], /no-store/);
      const info = await sharp(response.body).metadata();
      assert.equal(info.format, 'webp');
      assert(!info.exif);
      assert.deepEqual((await fetchBatch()).items[0].image, body.image);
      await call('delete', 'posts/' + body.id, b.token);
      await call('get', photo, b.token, null, 404);
      await call('get', previewPath, null, null, 404);
      assert(
        !require('node:fs').existsSync(
          'uploads/post-images/' + body.id + '.webp',
        ),
      );
    }
    console.log('Image validation, WebP, audience and cleanup passed');
    assert.equal(await db.model('AdDraft').countDocuments(), 0);
    assert.equal(await db.model('DirectMessage').countDocuments(), 0);
    await require('./policy-integration.cjs')({
      call, db, account, owner, admin, browser, b, privateMember,
    });
    console.log(
      'Reviews, drafts, blocks, transactional deletion and audit passed',
    );
  } finally {
    if (app) await app.close();
    await repl.stop();
  }
}
check().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
