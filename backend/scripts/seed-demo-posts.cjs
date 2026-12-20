const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const base = 'https://api.hindubusinessnetwork.in/api/v1/';
const topics = [
  ['Electronics sourcing', 'A fictional sourcing update for electronic components and local office devices.'],
  ['Component quality', 'A fictional quality-check workflow for small electronics buyers.'],
  ['Brand identity', 'A fictional studio preview for a small business identity project.'],
  ['Packaging ideas', 'A fictional design note about clear, practical product packaging.'],
  ['Fabric selection', 'A fictional look at selecting materials for wholesale textile orders.'],
  ['Textile samples', 'A fictional sample-board update for business buyers.'],
  ['Website planning', 'A fictional planning board for a small business website refresh.'],
  ['Workflow tools', 'A fictional example of a simpler internal team workflow.'],
  ['Office furniture', 'A fictional concept for adaptable desks and storage.'],
  ['Display fixtures', 'A fictional retail display proposal for a growing shop.'],
  ['Shipping cartons', 'A fictional packaging comparison for small parcel orders.'],
  ['Printed packaging', 'A fictional print-and-packaging concept for local brands.'],
  ['Freight coordination', 'A fictional dispatch plan for city-to-city business deliveries.'],
  ['Local distribution', 'A fictional delivery-route planning update.'],
  ['Packaged snacks', 'A fictional product presentation for a snack range.'],
  ['Gift packs', 'A fictional seasonal gift-packaging concept.'],
  ['Rooftop solar', 'A fictional site-assessment board for rooftop energy.'],
  ['Energy planning', 'A fictional business energy-planning checklist.'],
  ['Printed brochures', 'A fictional brochure layout preview for a local service.'],
  ['Retail displays', 'A fictional point-of-sale display study.'],
];
const colors = ['#8E4B25', '#285F70', '#685484', '#A96440', '#436A5B', '#8E7043', '#3E6287', '#8E5072', '#58785D', '#A05636'];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const esc = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

async function graphic(index) {
  const [topic] = topics[index];
  const color = colors[index % colors.length];
  const number = String(index + 1).padStart(2, '0');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
    <rect width="1200" height="800" fill="#F5F0E8"/>
    <rect x="0" y="0" width="1200" height="28" fill="${color}"/>
    <circle cx="1030" cy="198" r="270" fill="${color}" opacity=".13"/>
    <circle cx="1110" cy="140" r="155" fill="${color}" opacity=".18"/>
    <path d="M 665 625 C 810 420, 1060 505, 1240 300" fill="none" stroke="${color}" stroke-width="4" opacity=".25"/>
    <rect x="74" y="82" width="206" height="52" rx="26" fill="${color}"/>
    <text x="177" y="116" font-family="Arial,sans-serif" font-size="25" font-weight="700" text-anchor="middle" fill="white">HBN · DEMO</text>
    <text x="78" y="278" font-family="Arial,sans-serif" font-size="31" letter-spacing="6" fill="${color}">BUSINESS NETWORK</text>
    <text x="76" y="390" font-family="Arial,sans-serif" font-size="65" font-weight="700" fill="#242019">${esc(topic)}</text>
    <rect x="78" y="435" width="590" height="5" fill="${color}"/>
    <text x="78" y="520" font-family="Arial,sans-serif" font-size="30" fill="#554B41">Fictional example for testing</text>
    <text x="78" y="708" font-family="Arial,sans-serif" font-size="25" fill="#6B6259">HINDU BUSINESS NETWORK</text>
    <text x="1110" y="706" font-family="Arial,sans-serif" font-size="79" font-weight="700" text-anchor="end" fill="${color}">${number}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function api(url, { method = 'GET', token, json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json) headers['Content-Type'] = 'application/json';
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(base + url, {
      method, headers, body: form || (json ? JSON.stringify(json) : undefined),
      redirect: 'error', signal: AbortSignal.timeout(30000),
    });
    if (response.status === 429 && attempt === 0) { await sleep(65000); continue; }
    if (!response.ok) throw new Error(`${method} ${url} failed with HTTP ${response.status}: ${(await response.text()).slice(0, 180)}`);
    return response.status === 204 ? null : response.json();
  }
}

async function main() {
  if (process.env.ALLOW_LIVE_DEMO_POSTS !== 'HBN_DEMO_20')
    throw new Error('Set ALLOW_LIVE_DEMO_POSTS=HBN_DEMO_20 for this authorized showcase import');
  const credentialsPath = process.env.DEMO_CREDENTIALS_FILE;
  if (!credentialsPath || !path.isAbsolute(credentialsPath))
    throw new Error('Set DEMO_CREDENTIALS_FILE to the private absolute credential-file path');
  const file = await fs.readFile(credentialsPath, 'utf8');
  const rows = file.split(/\r?\n/).filter(line => line && !line.startsWith('#'));
  if (rows.shift() !== 'email\tpassword' || rows.length !== 10) throw new Error('Expected ten demo credentials');
  const accounts = [];
  for (const [index, line] of rows.entries()) {
    const [email, password] = line.split('\t');
    if (email !== `hbn-demo-${String(index + 1).padStart(2, '0')}@example.com` || !password) throw new Error('Demo credential mismatch');
    const login = await api('auth/login', { method: 'POST', json: { email, password } });
    accounts.push({ token: login.accessToken, userId: login.user.id });
    await sleep(350);
  }
  const existing = new Map();
  for (const account of accounts) {
    const page = await api('posts/author/me?limit=50', { token: account.token });
    for (const post of page.items) {
      const match = /^\[HBN DEMO POST (\d{2})\/20\]/.exec(post.content);
      if (match) existing.set(Number(match[1]), post);
    }
    await sleep(350);
  }
  if (process.argv.includes('--check')) {
    process.stdout.write(`${existing.size}/20 marked demo posts already exist. No content changed.\n`);
    return;
  }
  const posts = [];
  let created = 0, comments = 0, likes = 0;
  for (let index = 0; index < topics.length; index++) {
    const number = index + 1;
    const owner = accounts[Math.floor(index / 2)];
    let post = existing.get(number);
    if (!post) {
      const form = new FormData();
      form.set('content', `[HBN DEMO POST ${String(number).padStart(2, '0')}/20] ${topics[index][1]} This is fictional test content, not a real offer or customer claim.`);
      form.set('visibility', 'members');
      form.set('image', new Blob([await graphic(index)], { type: 'image/png' }), `hbn-demo-${number}.png`);
      post = await api('posts', { method: 'POST', token: owner.token, form });
      created++;
    }
    if (!post.id || post.visibility !== 'members' || !post.image?.width) throw new Error(`Demo post ${number} is missing its private image`);
    posts.push(post);
    if (number % 5 === 0) process.stdout.write(`${number}/20 image posts ready.\n`);
    await sleep(550);
  }
  for (let index = 0; index < posts.length; index++) {
    const post = posts[index];
    const marker = `[HBN DEMO COMMENT ${String(index + 1).padStart(2, '0')}/20]`;
    const peer = (Math.floor(index / 2) + 1) % 10;
    const reply = await api(`posts/${post.id}/comments?limit=50`, { token: accounts[peer].token });
    if (!reply.items.some(item => item.content.startsWith(marker))) {
      await api(`posts/${post.id}/comments`, { method: 'POST', token: accounts[peer].token,
        json: { content: `${marker} Fictional test reply from another demo member.` } });
      comments++;
    }
    for (const offset of [0, 1]) {
      await api(`posts/${post.id}/reaction`, { method: 'POST', token: accounts[(peer + offset) % 10].token });
      likes++;
      await sleep(450);
    }
    if ((index + 1) % 5 === 0) process.stdout.write(`${index + 1}/20 comment and like sets ready.\n`);
    await sleep(400);
  }
  process.stdout.write(`Demo seeding complete: ${created} new image posts, ${comments} new comments, ${likes} confirmed likes.\n`);
}

main().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
