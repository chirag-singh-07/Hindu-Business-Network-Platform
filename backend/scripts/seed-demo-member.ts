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

const scrypt = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    scryptCallback(
      password,
      salt,
      64,
      { N: 32_768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, result) => (error ? reject(error) : resolve(result as Buffer)),
    );
  });

async function main(): Promise<void> {
  const environment = process.env.NODE_ENV ?? 'development';
  if (!['development', 'test'].includes(environment)) {
    throw new Error('Demo member seeding is disabled outside development/test.');
  }
  if (process.env.ALLOW_DEMO_MEMBER_SEED !== 'true') {
    throw new Error('Set ALLOW_DEMO_MEMBER_SEED=true for this one-time action.');
  }

  const uri = process.env.MONGODB_URI;
  const email = process.env.DEMO_MEMBER_EMAIL?.trim().toLowerCase();
  const password = process.env.DEMO_MEMBER_PASSWORD;
  if (!uri || !email || !email.includes('@') || !password) {
    throw new Error('MongoDB URI and demo member credentials are required.');
  }
  const databaseName =
    decodeURIComponent(new URL(uri).pathname.slice(1)) || 'test';
  if (!['test', 'development', 'hbn_dev', 'hbn_test'].includes(databaseName)) {
    throw new Error('Demo member seeding requires a development/test database name.');
  }
  if (
    uri.startsWith('mongodb+srv://') &&
    process.env.ALLOW_REMOTE_DEMO_MEMBER_SEED !== 'true'
  ) {
    throw new Error('Remote seed requires ALLOW_REMOTE_DEMO_MEMBER_SEED=true.');
  }

  ensureSrvDnsInDevelopment(uri);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  try {
    const users = mongoose.model<User>('User', UserSchema);
    const existing = await users.findOne({ email }).select('_id');
    if (existing) {
      process.stdout.write('Demo member already exists; no account or password changed.\n');
      return;
    }
    const salt = randomBytes(16);
    const hash = await scrypt(password, salt);
    await users.create({
      email,
      passwordHash: `scrypt$32768$8$1$${salt.toString('base64url')}$${hash.toString('base64url')}`,
      role: UserRole.Member,
      status: UserStatus.Active,
    });
    process.stdout.write('Development demo member created and active.\n');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown seed error';
  process.stderr.write(`Demo member seed failed: ${message}\n`);
  process.exitCode = 1;
});
