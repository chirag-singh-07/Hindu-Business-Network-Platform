const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

module.exports = async function policies({
  call,
  db,
  account,
  owner,
  admin,
  browser,
  b,
  privateMember,
}) {
  const member = await account('applicant');
  await call('get','admin/staff',admin.token,null,403,browser);
  await call('get','admin/staff',owner.token,null,403);
  await call('get','admin/staff',owner.token,null,200,browser);
  await call('get','admin/members/'+member.id,owner.token,null,200,browser);
  await call('patch','admin/accounts/'+owner.id+'/status',owner.token,{status:'suspended',reason:'test'},409,browser);
  await call('patch','admin/accounts/'+member.id+'/status',owner.token,{status:'suspended',reason:'test'},200,browser);
  await call('get','auth/me',member.token,null,401);
  await call('patch','admin/accounts/'+member.id+'/status',owner.token,{status:'active',reason:'test'},200,browser);
  await call('get','auth/me',member.token,null,401);
  const fixture = await account('policy-applicant');
  member.id=fixture.id;
  member.token=fixture.token;
  await call('get','admin/accounts/'+member.id+'/sessions',owner.token,null,200,browser);
  const viewer = await account('viewer');
  const api = async (
    method,
    path,
    identity,
    body,
    status = method === 'post' ? 201 : 200,
    headers,
  ) => (await call(method, path, identity.token, body, status, headers)).body;
  const staff = (method, path, body, status = 200) =>
    api(method, 'admin/' + path, owner, body, status, browser);
  const submit = () => api('post', 'members/me/verification', member);
  const queue = () => staff('get', 'verifications');
  const decide = (id, action, status) =>
    staff(
      'patch',
      'verifications/' + id,
      { action, reason: 'Review result' },
      status,
    );
  const stats = () => api('get', 'members/me/stats', member);
  const history = () => api('get', 'members/me/reputation', member);
  await api('get', 'admin/verifications', admin, null, 403, browser);
  await api('get', 'admin/verifications', owner, null, 403);
  await api('get', 'members/me/reputation', admin, null, 403, browser);
  await db.model('BusinessProfile').create({
    userId: member.id,
    businessName: 'Sample',
    businessType: 'service_based',
    industry: 'Design',
    contactEmail: 'hidden@example.org',
    website: 'https://example.org',
    logoFileName: randomUUID() + '.png',
  });
  await db
    .model('MemberProfile')
    .updateOne(
      { userId: member.id },
      { headline: 'Designer', bio: 'Design studio' },
    );
  await Promise.all([history(), stats(), history()]);
  assert.equal((await history()).items.length, 1);
  assert.equal((await stats()).points, 50);
  assert.equal((await submit()).status, 'pending');
  await api('post', 'members/me/verification', member, null, 409);
  const [review] = (await queue()).items;
  assert(review.reviewId);
  for (const key of [
    'contactEmail',
    'contactPhone',
    'logoFileName',
    'gstin',
    'addressLine1',
    'userId',
  ])
    assert(!Object.hasOwn(review, key));
  await staff(
    'patch',
    'verifications/' + review.reviewId,
    { action: 'approve', reason: ' ' },
    400,
  );
  await api(
    'patch',
    'members/me/business-profile',
    member,
    { verificationStatus: 'verified' },
    400,
  );
  await api('patch', 'members/me/business-profile', member, {
    businessName: 'Changed name',
  });
  await decide(review.reviewId, 'approve', 409);
  await submit();
  const id = (await queue()).items[0].reviewId;
  await decide(id, 'reject');
  assert.equal(
    (await api('get', 'members/me/verification', member)).reason,
    'Review result',
  );
  await submit();
  const fresh = (await queue()).items[0].reviewId;
  assert.notEqual(fresh, id);
  await decide(id, 'approve', 409);
  await decide(fresh, 'approve');
  const peer = await api(
    'get',
    'members/' + member.id + '/business-profile',
    viewer,
  );
  assert.equal(peer.verificationStatus, 'verified');
  assert(!JSON.stringify(peer).includes('Review result'));
  assert(!peer.reviewId);
  await api('patch', 'members/me/business-profile', member, {
    visibility: 'private',
    businessName: 'Changed name',
  });
  assert.equal((await stats()).points, 150);
  assert((await stats()).badges.includes('business_profile_reviewed'));
  await decide(fresh, 'revoke');
  assert.equal((await history()).items[0].delta, -100);
  await submit();
  await decide((await queue()).items[0].reviewId, 'approve');
  await api('patch', 'members/me/business-profile', member, {
    industry: 'Arts',
  });
  assert.equal((await stats()).points, 50);
  const reviewRows = await db.model('PeerReview').create(
    [viewer, b, privateMember, admin].map((person) => ({
      author: person.id,
      subject: member.id,
      staffAuthored: person === admin,
      rating: 5,
      text: 'Helpful',
    })),
  );
  assert.equal((await stats()).points, 110);
  assert((await stats()).badges.includes('trusted'));
  assert(
    (await api('get', 'rankings', viewer)).items
      .find((item) => item.userId === member.id)
      .badges.includes('trusted'),
  );
  await api('delete', 'reviews/' + reviewRows[0].id, viewer);
  assert.equal((await history()).items[0].delta, -20);
  assert(!(await stats()).badges.includes('trusted'));
  console.log(
    'Review revisions, decisions, privacy, concurrent scoring and reversals passed',
  );

  const creative = {
    title: 'Studio',
    copy: 'Portfolio',
    url: 'https://example.org/work',
  };
  const payload = (draftId) => ({
    draftId,
    clientId: randomUUID(),
    startsAt: new Date(Date.now() - 1000).toISOString(),
    endsAt: new Date(Date.now() + 3600000).toISOString(),
  });
  const draft = await api('post', 'ads/drafts', member, creative);
  const request = payload(draft.id);
  const submitAd = (person, input, status) =>
    api('post', 'ads/campaigns', person, input, status);
  const serve = async (person = viewer) =>
    (await api('post', 'ads/serve', person)).ad;
  const reviewAd = (id, action, revision, status) =>
    staff(
      'patch',
      'ads/campaigns/' + id,
      { action, revision, reason: 'Pilot moderation' },
      status,
    );
  await submitAd(viewer, request, 404);
  await submitAd(member, { ...request, endsAt: request.startsAt }, 400);
  await submitAd(member, { ...request, status: 'approved' }, 400);
  const campaign = await submitAd(member, request);
  assert.equal((await submitAd(member, request)).id, campaign.id);
  await submitAd(member, payload(draft.id), 409);
  await api('put', 'ads/drafts/' + draft.id, member, {
    ...creative,
    title: 'Changed',
  });
  assert.equal(await serve(), null);
  await api('get', 'admin/ads/campaigns', admin, null, 403, browser);
  assert.equal(
    (await staff('get', 'ads/campaigns?status=pending')).items[0].title,
    'Studio',
  );
  await reviewAd(campaign.id, 'approve', 1);
  await reviewAd(campaign.id, 'pause', 1, 409);
  assert.equal(await serve(member), null);
  await api('put', 'blocks/' + member.id, viewer);
  assert.equal(await serve(), null);
  await api('delete', 'blocks/' + member.id, viewer);
  const responses = (await Promise.all([serve(), serve()])).filter(Boolean);
  assert.equal(responses.length, 1);
  const [ad] = responses;
  assert.equal(ad.label, 'Sponsored');
  assert.equal(ad.title, 'Studio');
  const event = (name, person = viewer, status) =>
    api(
      'post',
      'ads/deliveries/' + ad.deliveryId + '/events',
      person,
      { event: name },
      status,
    );
  await event('impression', member, 404);
  await event('click', viewer, 409);
  const impressions = await Promise.all([
    event('impression'),
    event('impression'),
  ]);
  assert.equal(impressions.filter((e) => e.recorded).length, 1);
  await reviewAd(campaign.id, 'pause', 2);
  await event('click', viewer, 404);
  assert.equal(await serve(b), null);
  await reviewAd(campaign.id, 'resume', 3);
  assert((await event('click')).recorded);
  assert(!(await event('click')).recorded);
  const [metrics] = (await api('get', 'ads/campaigns', member)).items;
  assert.deepEqual(
    [metrics.served, metrics.impressions, metrics.clicks],
    [1, 1, 1],
  );
  assert(!JSON.stringify(metrics).includes(viewer.id));
  assert.equal(await serve(), null);
  const third = await account('third');
  for (const person of [b, privateMember, third]) {
    const d = await api('post', 'ads/drafts', person, creative);
    const c = await submitAd(person, payload(d.id));
    await reviewAd(c.id, 'approve', 1);
  }
  assert(await serve());
  assert(await serve());
  assert.equal(await serve(), null);
  const cancel = 'ads/campaigns/' + campaign.id + '/cancel';
  await api('post', cancel, viewer, null, 404);
  assert.equal((await api('post', cancel, member)).status, 'cancelled');
  const retry = await submitAd(member, payload(draft.id));
  assert.equal((await reviewAd(retry.id, 'reject', 1)).status, 'rejected');
  const audit = await staff('get', 'audit');
  assert(audit.items.some((e) => e.action === 'business.revoked'));
  assert(audit.items.some((e) => e.action === 'campaign.paused'));
  assert(!JSON.stringify(audit).includes('Pilot moderation'));
  await staff('delete', 'members/' + member.id);
  for (const name of ['PilotCampaign', 'PilotDelivery', 'ReputationEntry'])
    assert.equal(await db.model(name).countDocuments({ owner: member.id }), 0);
  assert.equal(
    await db.model('AdminAuditLog').countDocuments({ subjectId: member.id }),
    0,
  );
  console.log(
    'Campaign snapshots, moderation, blocks, caps, receipt ownership, retries and erasure passed',
  );
};
