import 'reflect-metadata';
import 'dotenv/config';
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import mongoose from 'mongoose';
import { ensureSrvDnsInDevelopment } from '../src/config/dns-fallback';
import {
  User,
  UserRole,
  UserSchema,
  UserStatus,
} from '../src/modules/identity/schemas/user.schema';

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

async function main(): Promise<void> {
  const email = process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_SUPER_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12 || password.length > 128) {
    throw new Error(
      'Set a valid bootstrap email and a 12–128 character password in the environment.',
    );
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
  ensureSrvDnsInDevelopment(process.env.MONGODB_URI);

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10_000,
  });
  const users = mongoose.model<User>('User', UserSchema);
  const existingSuperAdmin = await users.exists({ role: UserRole.SuperAdmin });
  if (existingSuperAdmin)
    throw new Error(
      'A super admin already exists; bootstrap is one-time only.',
    );
  const existingAccount = await users.exists({ email });
  if (existingAccount)
    throw new Error(
      'That email already belongs to an account; bootstrap will not promote it.',
    );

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
    'Initial super admin created. Remove the bootstrap credentials from the environment now.\n',
  );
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
      `Super admin bootstrap failed: ${safeMessage}\nCheck the environment, database, and one-time bootstrap conditions.\n`,
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
