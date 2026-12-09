import 'reflect-metadata';
import 'dotenv/config';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import mongoose from 'mongoose';
import { ensureSrvDnsInDevelopment } from '../src/config/dns-fallback';
import {
  UserRole,
  UserSchema,
  UserStatus,
} from '../src/modules/identity/schemas/user.schema';
import type { User } from '../src/modules/identity/schemas/user.schema';

const scrypt = (
  password: string,
  salt: Buffer,
  length: number,
  options: { N: number; r: number; p: number; maxmem: number },
) =>
  new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, length, options, (error, result) => {
      if (error) reject(error);
      else resolve(result as Buffer);
    });
  });

type SuperAdminSummary = {
  email: string;
  status: UserStatus;
  createdAt?: Date;
};

async function ensureMultiSuperAdminIndex(
  users: mongoose.Model<User>,
): Promise<void> {
  const indexes = await users.collection.indexes().catch(() => []);
  const legacyUniqueRoleIndex = indexes.find(
    (index) =>
      index.name === 'role_1' &&
      Boolean(index.unique) &&
      index.partialFilterExpression?.role === UserRole.SuperAdmin,
  );
  if (legacyUniqueRoleIndex) {
    await users.collection.dropIndex('role_1');
  }
  await users.syncIndexes();
}

async function listSuperAdmins(users: mongoose.Model<User>): Promise<void> {
  const superAdmins = await users
    .find({ role: UserRole.SuperAdmin })
    .select('email status createdAt')
    .sort({ createdAt: 1 })
    .lean<SuperAdminSummary[]>();

  process.stdout.write(`\nSuper Admins (${superAdmins.length} total):\n`);
  if (superAdmins.length === 0) {
    process.stdout.write('  (none found)\n');
    return;
  }

  superAdmins.forEach((account, idx) => {
    const created =
      account.createdAt instanceof Date
        ? account.createdAt.toISOString()
        : 'unknown';
    process.stdout.write(
      `  ${idx + 1}. ${account.email} [status=${account.status}, created=${created}]\n`,
    );
  });
}

async function main(): Promise<void> {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
  ensureSrvDnsInDevelopment(process.env.MONGODB_URI);

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10_000,
  });

  const users = mongoose.model<User>('User', UserSchema);
  await ensureMultiSuperAdminIndex(users);

  const listOnly = process.argv.includes('--list');
  const email = process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_SUPER_ADMIN_PASSWORD;

  if (listOnly || (!email && !password)) {
    await listSuperAdmins(users);
    if (!listOnly) {
      process.stdout.write(
        '\nTo create another super admin, set BOOTSTRAP_SUPER_ADMIN_EMAIL and BOOTSTRAP_SUPER_ADMIN_PASSWORD (12–128 chars) and run `npm run admin:bootstrap`.\n',
      );
    }
    return;
  }

  if (
    !email ||
    !email.includes('@') ||
    !password ||
    password.length < 12 ||
    password.length > 128
  ) {
    throw new Error(
      'Set a valid bootstrap email and a 12–128 character password in the environment.',
    );
  }

  const existingAccount = await users
    .findOne({ email })
    .select('email role status')
    .lean<{ email: string; role: UserRole; status: UserStatus } | null>();

  if (existingAccount) {
    if (existingAccount.role === UserRole.SuperAdmin) {
      process.stdout.write(
        `Super admin account already exists for ${existingAccount.email}.\n`,
      );
      await listSuperAdmins(users);
      return;
    }
    throw new Error(
      `That email already belongs to a ${existingAccount.role} account; bootstrap will not promote or overwrite it.`,
    );
  }

  const salt = randomBytes(16);
  const derived = (await scrypt(password, salt, 64, {
    N: 1 << 15,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  })) as Buffer;
  const passwordHash = `scrypt$32768$8$1$${salt.toString('base64url')}$${derived.toString('base64url')}`;
  await users.create({
    email,
    passwordHash,
    role: UserRole.SuperAdmin,
    status: UserStatus.Active,
  });

  process.stdout.write(
    `Super admin created for ${email}. Clear BOOTSTRAP_SUPER_ADMIN_PASSWORD from the environment when finished.\n`,
  );
  await listSuperAdmins(users);
}

main()
  .catch((error: unknown) => {
    const rawMessage =
      error instanceof Error ? error.message : 'Unexpected bootstrap error.';
    const safeMessage = rawMessage.replace(
      /mongodb(\+srv)?:\/\/[^@\s]+@/gi,
      'mongodb$1://***@',
    );
    process.stderr.write(
      `Super admin bootstrap failed: ${safeMessage}\nCheck the environment and database connection.\n`,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
