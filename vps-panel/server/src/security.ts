import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import * as argon2 from 'argon2';
import * as OTPAuth from 'otpauth';
import { config } from './config.js';
import { db } from './database.js';

export const sha256 = (value: string | Buffer): string => createHash('sha256').update(value).digest('hex');
export const randomToken = (bytes = 32): string => randomBytes(bytes).toString('base64url');

export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function encryptTotpSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', config.encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64url')).join('.');
}

export function decryptTotpSecret(value: string): string {
  const [ivText, tagText, encryptedText] = value.split('.');
  if (!ivText || !tagText || !encryptedText) throw new Error('Stored TOTP secret is invalid');
  const decipher = createDecipheriv('aes-256-gcm', config.encryptionKey, Buffer.from(ivText, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagText, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(encryptedText, 'base64url')), decipher.final()]).toString('utf8');
}

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id, memoryCost: 65_536, timeCost: 3, parallelism: 1 });
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try { return await argon2.verify(hash, password); } catch { return false; }
}

export function newTotp(username: string): { secret: string; uri: string } {
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({ issuer: 'VPS Panel', label: username, algorithm: 'SHA1', digits: 6, period: 30, secret });
  return { secret: secret.base32, uri: totp.toString() };
}

export function totpUriForSecret(username: string, encodedSecret: string): string {
  const secret = OTPAuth.Secret.fromBase32(encodedSecret);
  return new OTPAuth.TOTP({ issuer: 'VPS Panel', label: username, algorithm: 'SHA1', digits: 6, period: 30, secret }).toString();
}

export function verifyTotp(secret: string, code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const totp = new OTPAuth.TOTP({ issuer: 'VPS Panel', algorithm: 'SHA1', digits: 6, period: 30, secret: OTPAuth.Secret.fromBase32(secret) });
  return totp.validate({ token: code, window: 1 }) !== null;
}

export function issueSession(userId: string, scope: 'setup' | 'admin'): { id: string; csrf: string; token: string } {
  const token = randomToken();
  const csrf = randomToken(24);
  const id = randomUUID();
  const now = Date.now();
  db.prepare(`INSERT INTO sessions(id, token_hash, csrf_hash, user_id, scope, expires_at, created_at, last_seen_at)
    VALUES(?, ?, ?, ?, ?, ?, ?, ?)`).run(id, sha256(token), sha256(csrf), userId, scope, now + config.sessionHours * 3_600_000, now, now);
  return { id, csrf, token };
}

export function rotateCsrf(sessionId: string): string {
  const csrf = randomToken(24);
  db.prepare('UPDATE sessions SET csrf_hash = ?, last_seen_at = ? WHERE id = ?').run(sha256(csrf), Date.now(), sessionId);
  return csrf;
}

export function createBootstrapToken(): { token: string; expiresAt: number } {
  const token = randomToken(32);
  const expiresAt = Date.now() + 10 * 60_000;
  db.prepare('DELETE FROM bootstrap_tokens WHERE used_at IS NOT NULL OR expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO bootstrap_tokens(token_hash, expires_at) VALUES (?, ?)').run(sha256(token), expiresAt);
  return { token, expiresAt };
}

export function createActionNonce(userId: string, action: string, parametersHash: string): string {
  const nonce = randomToken(32);
  const now = Date.now();
  db.prepare('DELETE FROM action_nonces WHERE expires_at < ? OR consumed_at IS NOT NULL').run(now);
  db.prepare('INSERT INTO action_nonces(nonce_hash, user_id, action, parameters_hash, expires_at) VALUES (?, ?, ?, ?, ?)')
    .run(sha256(nonce), userId, action, parametersHash, now + config.actionNonceSeconds * 1000);
  return nonce;
}

export function consumeActionNonce(input: { nonce: string; userId: string; action: string; parametersHash: string }): boolean {
  const now = Date.now();
  const consume = db.transaction(() => {
    const row = db.prepare(`SELECT action, parameters_hash FROM action_nonces
      WHERE nonce_hash = ? AND user_id = ? AND expires_at >= ? AND consumed_at IS NULL`)
      .get(sha256(input.nonce), input.userId, now) as { action: string; parameters_hash: string } | undefined;
    if (!row || row.action !== input.action || !safeEqual(row.parameters_hash, input.parametersHash)) return false;
    return db.prepare('UPDATE action_nonces SET consumed_at = ? WHERE nonce_hash = ? AND consumed_at IS NULL')
      .run(now, sha256(input.nonce)).changes === 1;
  });
  return consume.immediate();
}

export function isActionLocked(userId: string): boolean {
  const row = db.prepare('SELECT locked_until FROM action_failures WHERE user_id = ?').get(userId) as { locked_until: number | null } | undefined;
  return Boolean(row?.locked_until && row.locked_until > Date.now());
}

export function recordActionFailure(userId: string): { locked: boolean; retryAt?: number } {
  const now = Date.now();
  const transaction = db.transaction(() => {
    const row = db.prepare('SELECT failures, window_started_at, locked_until FROM action_failures WHERE user_id = ?').get(userId) as { failures: number; window_started_at: number; locked_until: number | null } | undefined;
    if (row?.locked_until && row.locked_until > now) return { locked: true, retryAt: row.locked_until };
    const failures = row && now - row.window_started_at < 15 * 60_000 ? row.failures + 1 : 1;
    const started = row && now - row.window_started_at < 15 * 60_000 ? row.window_started_at : now;
    const lockedUntil = failures >= config.actionFailureLimit ? now + config.actionLockoutMinutes * 60_000 : null;
    db.prepare(`INSERT INTO action_failures(user_id, failures, window_started_at, locked_until) VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET failures=excluded.failures, window_started_at=excluded.window_started_at, locked_until=excluded.locked_until`)
      .run(userId, failures, started, lockedUntil);
    return lockedUntil ? { locked: true, retryAt: lockedUntil } : { locked: false };
  });
  return transaction.immediate();
}

export function clearActionFailures(userId: string): void {
  db.prepare('DELETE FROM action_failures WHERE user_id = ?').run(userId);
}
