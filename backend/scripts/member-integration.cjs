const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { WebSocket } = require('ws');

async function open(app, account) {
  const ws = new WebSocket(
    'ws://127.0.0.1:' + app.getHttpServer().address().port + '/api/v1/live',
  );
  function wait(type) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        ws.terminate();
        reject(Error('Missing ' + type));
      }, 8000);
      const receive = (data) => {
        const event = JSON.parse(String(data));
        if (event.type !== type) return;
        ws.off('message', receive);
        clearTimeout(timer);
        resolve(event);
      };
      ws.on('message', receive);
    });
  }
  const ready = wait('ready');
  ws.once('open', () => ws.send('Bearer ' + account.token));
  await ready;
  return {
    wait,
    close: () => ws.terminate(),
    request: async (type, payload, response) => {
      const requestId = randomUUID();
      const result = wait(response);
      ws.send(JSON.stringify({ type, version: 1, requestId, ...payload }));
      const event = await result;
      assert.equal(event.requestId, requestId);
      return event;
    },
  };
}

module.exports = async function extras({
  call,
  app,
  a,
  b,
  c,
  owner,
  admin,
  browser,
  publicPost,
  sent,
  path,
  db,
}) {
  const settings = 'notifications/preferences';
  const exported = await call('get', 'members/me/export', a.token);
  assert.match(exported.headers['cache-control'], /no-store/);
  assert.equal(exported.body.account.email, a.email);
  assert.equal(exported.body.profile.userId, a.id);
  assert(
    !JSON.stringify(exported.body).match(
      /passwordHash|refreshToken|logoFileName/i,
    ),
  );
  await call('get', 'members/me/export', admin.token, null, 403);
  const pref = (await call('get', settings, a.token)).body;
  assert.equal(pref.presence, false);
  assert.equal(pref.typing, false);
  await call('put', settings, a.token, { ...pref, owner: b.id }, 400);
  const register = 'notifications/devices';
  const device = { token: randomUUID(), platform: 'android' };
  const registered = (await call('put', register, a.token, device)).body;
  assert.equal(
    (await call('put', register, a.token, device)).body.id,
    registered.id,
  );
  await call('delete', register + '/' + registered.id, b.token);
  const devices = (await call('get', register, a.token)).body.items;
  assert.equal(devices.length, 1);
  assert(!JSON.stringify(devices).includes(device.token));
  await call('delete', register + '/' + registered.id, a.token);
  assert.equal((await call('get', register, a.token)).body.items.length, 0);
  const deletion = 'members/me/deletion-request';
  await call('put', deletion, a.token, { reason: ' ' }, 400);
  await call('put', deletion, a.token, { reason: 'Synthetic request' });
  assert.equal((await call('get', deletion, b.token)).body.pending, false);
  await call('get', 'admin/deletion-requests', admin.token, null, 403, browser);
  assert.equal(
    (
      await call(
        'get',
        'admin/deletion-requests',
        owner.token,
        null,
        200,
        browser,
      )
    ).body.items[0].userId,
    a.id,
  );
  await call('delete', deletion, a.token);
  assert.equal((await call('get', deletion, a.token)).body.pending, false);
  const sessions = (await call('get', 'auth/sessions', a.token)).body.items;
  const current = sessions.find((s) => s.current);
  assert.ok(current);
  const others = (await call('get', 'auth/sessions', b.token)).body.items;
  assert(others.some((s) => !s.current));
  await call('delete', 'auth/sessions/others', b.token);
  assert.equal(
    (await call('get', 'auth/sessions', b.token)).body.items.length,
    1,
  );
  await call('delete', 'auth/sessions/' + current.id, a.token, null, 400);
  await call('delete', 'auth/sessions/' + current.id, b.token);
  await call('get', 'auth/me', a.token);
  await call('get', 'directory?city=Town', a.token, null, 403);
  assert.equal(
    (await call('get', 'directory/suggestions', a.token)).body.items.length,
    0,
  );
  const save = 'posts/' + publicPost.id + '/save';
  await call('put', save, b.token);
  await call('put', save, b.token);
  const saved = (await call('get', 'posts/saved', b.token)).body.items;
  assert.equal(saved.length, 1);
  assert.equal(saved[0].saved, true);
  assert.equal(
    (await call('get', 'posts/saved', a.token)).body.items.length,
    0,
  );
  assert.equal(
    (await call('get', 'posts/author/' + a.id, b.token)).body.total,
    2,
  );
  await call('get', 'posts/author/' + c.id, b.token, null, 404);
  const stats = (await call('get', 'members/me/stats', a.token)).body;
  assert.equal(stats.posts, 2);
  assert.equal(stats.following, 1);
  await call('delete', save, b.token);
  assert.equal(
    (await call('get', 'posts/saved', b.token)).body.items.length,
    0,
  );
  await call('get', 'rankings?period=month', a.token);
  await call('get', 'rankings?period=no', b.token, null, 400);
  await call(
    'get',
    path + '?before=' + sent.id + '&after=' + sent.id,
    a.token,
    null,
    400,
  );
  const sender = await open(app, a);
  let receiver;
  try {
    receiver = await open(app, b);
    assert.equal(
      (await sender.request('join', { peer: c.id }, 'error')).status,
      404,
    );
    await sender.request('join', { peer: b.id }, 'joined');
    const opted = { ...pref, typing: true, presence: true };
    for (const account of [a, b])
      await call('put', settings, account.token, opted);
    const presence = sender.wait('presence');
    await receiver.request('join', { peer: a.id }, 'joined');
    assert.equal((await presence).active, true);
    const typing = receiver.wait('typing');
    await sender.request('typing', { active: true }, 'ack');
    assert.equal((await typing).active, true);
    const notice = receiver.wait('message.created');
    const payload = { clientId: randomUUID(), text: 'Synthetic live message' };
    const result = await sender.request('send', payload, 'sent');
    const hint = await notice;
    assert.equal(hint.id, result.id);
    assert(!('text' in hint));
    assert.equal((await sender.request('send', payload, 'sent')).id, result.id);
    assert.equal(
      (await sender.request('send', { ...payload, text: 'Conflict' }, 'error'))
        .status,
      409,
    );
    const delta = (await call('get', path + '?after=' + sent.id, a.token)).body
      .items;
    assert.deepEqual(
      delta.map((m) => m.id),
      [result.id],
    );
    const inbox = 'notifications/inbox';
    assert.equal(
      (await call('get', inbox, b.token)).body.items[0].id,
      result.id,
    );
    await call('put', 'notifications/seen/' + result.id, b.token);
    assert.equal((await call('get', inbox, b.token)).body.items[0].seen, true);
    assert.equal(
      (await call('get', 'conversations', b.token)).body.items[0].unread,
      1,
    );
    await call('put', settings, b.token, { ...pref, messages: false });
    assert.equal((await call('get', inbox, b.token)).body.items.length, 0);
    const delivered = sender.wait('message.delivered');
    await receiver.request(
      'receipt',
      { id: result.id, state: 'delivered' },
      'receipt',
    );
    assert.equal((await delivered).id, result.id);
    const read = sender.wait('message.read');
    await receiver.request(
      'receipt',
      { id: result.id, state: 'read' },
      'receipt',
    );
    assert.equal((await read).id, result.id);
    const block = await db
      .model('MemberBlock')
      .create({ owner: b.id, peer: a.id });
    assert.equal((await sender.request('send', payload, 'error')).status, 404);
    await db.model('MemberBlock').deleteOne({ _id: block._id });
    await sender.request('leave', {}, 'left');
    assert.equal((await sender.request('send', payload, 'error')).status, 409);
    await db.model('DirectMessage').deleteOne({ _id: result.id });
    console.log(
      'Live chat, notifications, personal sessions, device privacy, discovery and bookmarks passed',
    );
  } finally {
    sender.close();
    receiver?.close();
    for (const account of [a, b])
      await call('put', settings, account.token, pref);
  }
};
