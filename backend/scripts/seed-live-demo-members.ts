import 'reflect-metadata';
import { randomBytes, randomUUID, scrypt as scryptCallback } from 'node:crypto';
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { UserRole, UserSchema, UserStatus } from '../src/modules/identity/schemas/user.schema';
import type { User } from '../src/modules/identity/schemas/user.schema';
import { MemberProfileSchema } from '../src/modules/members/schemas/member-profile.schema';
import type { MemberProfile } from '../src/modules/members/schemas/member-profile.schema';
import { BusinessProfileSchema, BusinessType,
  BusinessVerificationStatus } from '../src/modules/members/schemas/business-profile.schema';
import type { BusinessProfile } from '../src/modules/members/schemas/business-profile.schema';

type Demo = {
  name: string; city: string; state: string; headline: string; bio: string;
  business: string; type: BusinessType; industry: string; category: string;
  description: string; products: string[]; color: string;
};

const demos: Demo[] = [
  { name: 'Aarav Mehta', city: 'New Delhi', state: 'Delhi', headline: 'Demo electronics supplier',
    bio: 'Fictional HBN demo member exploring local electronics sourcing.', business: 'HBN Demo Electronics',
    type: BusinessType.ProductBased, industry: 'Electronics', category: 'Components',
    description: 'Fictional demo business supplying electronic components and office devices.',
    products: ['Electronic components', 'Office devices'], color: '#A4511C' },
  { name: 'Meera Iyer', city: 'Bengaluru', state: 'Karnataka', headline: 'Demo design consultant',
    bio: 'Fictional HBN demo member focused on design for small businesses.', business: 'HBN Demo Design Studio',
    type: BusinessType.ServiceBased, industry: 'Design', category: 'Creative services',
    description: 'Fictional demo studio offering brand identity and packaging design.',
    products: ['Brand identity', 'Packaging design'], color: '#9F5B42' },
  { name: 'Kabir Shah', city: 'Mumbai', state: 'Maharashtra', headline: 'Demo textile wholesaler',
    bio: 'Fictional HBN demo member working with textile buyers and suppliers.', business: 'HBN Demo Textiles',
    type: BusinessType.ProductBased, industry: 'Textiles', category: 'Wholesale',
    description: 'Fictional demo business trading fabrics and ready-made materials.',
    products: ['Cotton fabrics', 'Ready-made materials'], color: '#684D87' },
  { name: 'Nisha Rao', city: 'Hyderabad', state: 'Telangana', headline: 'Demo software founder',
    bio: 'Fictional HBN demo member building tools for growing teams.', business: 'HBN Demo Software',
    type: BusinessType.ServiceBased, industry: 'Technology', category: 'Software services',
    description: 'Fictional demo business providing website and workflow software services.',
    products: ['Website development', 'Workflow tools'], color: '#397C85' },
  { name: 'Vikram Sethi', city: 'Jaipur', state: 'Rajasthan', headline: 'Demo furniture maker',
    bio: 'Fictional HBN demo member interested in interior projects.', business: 'HBN Demo Furnishings',
    type: BusinessType.ProductBased, industry: 'Furniture', category: 'Manufacturing',
    description: 'Fictional demo workshop making office furniture and display fixtures.',
    products: ['Office furniture', 'Display fixtures'], color: '#95713B' },
  { name: 'Ananya Desai', city: 'Ahmedabad', state: 'Gujarat', headline: 'Demo packaging supplier',
    bio: 'Fictional HBN demo member serving consumer-product businesses.', business: 'HBN Demo Packaging',
    type: BusinessType.ProductBased, industry: 'Packaging', category: 'Supplies',
    description: 'Fictional demo supplier of cartons and printed packaging.',
    products: ['Shipping cartons', 'Printed packaging'], color: '#8B5B35' },
  { name: 'Rohan Nair', city: 'Kochi', state: 'Kerala', headline: 'Demo logistics operator',
    bio: 'Fictional HBN demo member interested in freight partnerships.', business: 'HBN Demo Logistics',
    type: BusinessType.ServiceBased, industry: 'Logistics', category: 'Transport',
    description: 'Fictional demo business coordinating freight and local distribution.',
    products: ['Freight coordination', 'Local distribution'], color: '#44765C' },
  { name: 'Pooja Verma', city: 'Lucknow', state: 'Uttar Pradesh', headline: 'Demo food producer',
    bio: 'Fictional HBN demo member developing packaged food products.', business: 'HBN Demo Foods',
    type: BusinessType.ProductBased, industry: 'Food processing', category: 'Packaged food',
    description: 'Fictional demo business making shelf-stable snacks and gift packs.',
    products: ['Packaged snacks', 'Gift packs'], color: '#B16838' },
  { name: 'Sahil Kapoor', city: 'Chandigarh', state: 'Chandigarh', headline: 'Demo solar consultant',
    bio: 'Fictional HBN demo member helping businesses plan energy projects.', business: 'HBN Demo Solar',
    type: BusinessType.ServiceBased, industry: 'Renewable energy', category: 'Consulting',
    description: 'Fictional demo practice assessing rooftop solar opportunities.',
    products: ['Solar assessment', 'Energy planning'], color: '#9C7930' },
  { name: 'Diya Sen', city: 'Kolkata', state: 'West Bengal', headline: 'Demo print specialist',
    bio: 'Fictional HBN demo member connecting brands with print services.', business: 'HBN Demo Printworks',
    type: BusinessType.ServiceBased, industry: 'Printing', category: 'Commercial printing',
    description: 'Fictional demo business producing brochures and retail displays.',
    products: ['Brochures', 'Retail displays'], color: '#76548A' },
];

const scrypt = (password: string, salt: Buffer) => new Promise<Buffer>((resolve, reject) => {
  scryptCallback(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
    (error, result) => error ? reject(error) : resolve(result as Buffer));
});

function credentials(text: string): Map<string, string> {
  const rows = text.split(/\r?\n/).filter(line => line && !line.startsWith('#'));
  if (rows.shift() !== 'email\tpassword' || rows.length !== demos.length)
    throw new Error('Credential file must have the header and exactly ten rows');
  const result = new Map<string, string>();
  for (const row of rows) {
    const [email, password, extra] = row.split('\t');
    if (!email || !password || extra !== undefined || !/^hbn-demo-(0[1-9]|10)@example\.com$/.test(email) ||
      password.length < 24 || password.length > 128 || result.has(email))
      throw new Error('Credential file contains an invalid demo row');
    result.set(email, password);
  }
  for (let index = 1; index <= demos.length; index++) {
    if (!result.has(`hbn-demo-${String(index).padStart(2, '0')}@example.com`))
      throw new Error('Credential file is missing a demo account');
  }
  return result;
}

async function main() {
  if (process.env.NODE_ENV !== 'production' || process.env.ALLOW_PRODUCTION_DEMO_SEED !== 'HBN_DEMO_10')
    throw new Error('This one-time production import requires an explicit confirmation flag');
  const uri = process.env.MONGODB_URI;
  const file = process.env.DEMO_CREDENTIALS_FILE;
  if (!uri || !file || !isAbsolute(file) || resolve(file).startsWith(resolve(process.cwd()) + '/'))
    throw new Error('Production database URI and an external absolute credential file are required');
  const metadata = await stat(file);
  if ((metadata.mode & 0o077) !== 0) throw new Error('Credential file must be owner-only (mode 600)');
  const passwords = credentials(await readFile(file, 'utf8'));
  const checkOnly = process.argv.includes('--check');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const users = mongoose.model<User>('User', UserSchema);
    const members = mongoose.model<MemberProfile>('MemberProfile', MemberProfileSchema);
    const businesses = mongoose.model<BusinessProfile>('BusinessProfile', BusinessProfileSchema);
    const emails = [...passwords.keys()];
    const existing = await users.find({ email: { $in: emails } }).select('_id email').lean();
    if (existing.length) throw new Error('One or more demo emails already exist; no accounts were changed');
    if (checkOnly) { process.stdout.write('Preflight passed: ten new demo emails and private credential file.\n'); return; }

    const prepared = await Promise.all(demos.map(async (demo, index) => {
      const email = `hbn-demo-${String(index + 1).padStart(2, '0')}@example.com`;
      const salt = randomBytes(16);
      const hash = await scrypt(passwords.get(email)!, salt);
      return { demo, email, passwordHash: `scrypt$32768$8$1$${salt.toString('base64url')}$${hash.toString('base64url')}`,
        logoFileName: `${randomUUID()}.png` };
    }));
    const logoDirectory = join(process.cwd(), 'uploads', 'business-logos');
    await mkdir(logoDirectory, { recursive: true });
    const written: string[] = [];
    try {
      for (const { demo, logoFileName } of prepared) {
        const svg = `<svg width="256" height="256" xmlns="http://www.w3.org/2000/svg"><rect width="256" height="256" rx="52" fill="${demo.color}"/><text x="128" y="117" font-family="sans-serif" font-weight="700" font-size="55" text-anchor="middle" fill="white">HBN</text><text x="128" y="166" font-family="sans-serif" font-size="28" text-anchor="middle" fill="white">DEMO</text></svg>`;
        const logo = await sharp(Buffer.from(svg)).png().toBuffer();
        const path = join(logoDirectory, logoFileName);
        await writeFile(path, logo, { flag: 'wx', mode: 0o600 });
        written.push(path);
      }
      await mongoose.connection.transaction(async session => {
        for (const { demo, email, passwordHash, logoFileName } of prepared) {
          const [firstName, ...lastName] = demo.name.split(' ');
          const user = await new users({ email, passwordHash, firstName,
            lastName: lastName.join(' '), role: UserRole.Member, status: UserStatus.Active,
            referralCode: randomBytes(10).toString('hex').toUpperCase() }).save({ session });
          await new members({ userId: user._id, fullName: demo.name,
            displayName: `${demo.name} · Demo`, headline: demo.headline, bio: demo.bio,
            city: demo.city, state: demo.state, countryCode: 'IN',
            visibility: 'members', locationVisibility: 'members' }).save({ session });
          await new businesses({ userId: user._id, businessName: demo.business,
            businessType: demo.type, industry: demo.industry, category: demo.category,
            description: demo.description, productsAndServices: demo.products,
            website: 'https://example.com', city: demo.city, state: demo.state, countryCode: 'IN',
            contactEmail: email, contactVisibility: 'private', visibility: 'members',
            verificationStatus: BusinessVerificationStatus.NotSubmitted,
            logoFileName }).save({ session });
        }
      });
    } catch (error) {
      await Promise.all(written.map(path => unlink(path).catch(() => undefined)));
      throw error;
    }
    process.stdout.write('Created ten active, fictional Free members with profiles, business profiles and private demo logos.\n');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`Demo import failed: ${error instanceof Error ? error.message : 'Unknown error'}\n`);
  process.exitCode = 1;
});
