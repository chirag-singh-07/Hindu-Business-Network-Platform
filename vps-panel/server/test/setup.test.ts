import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import * as OTPAuth from 'otpauth';
import { buildApp } from '../src/app.js';
import { db } from '../src/database.js';
import { consumeActionNonce, createActionNonce, createBootstrapToken, sha256 } from '../src/security.js';

function cookieValue(value: string | string[] | undefined, name: string): string {
  const headers = Array.isArray(value) ? value : value ? [value] : [];
  const found = headers.map((header) => header.split(';', 1)[0] ?? '').find((header) => header.startsWith(`${name}=`));
  if (!found) throw new Error(`Missing ${name} cookie`);
  return found.slice(name.length + 1);
}

describe('administrator bootstrap security flow', () => {
  beforeEach(() => {
    db.exec('DELETE FROM audit_events; DELETE FROM metric_samples; DELETE FROM action_failures; DELETE FROM auth_failures; DELETE FROM action_nonces; DELETE FROM recovery_codes; DELETE FROM sessions; DELETE FROM admin_users; DELETE FROM bootstrap_tokens;');
  });

  afterAll(() => db.close());

  it('requires a one-time token, enrolls TOTP, and upgrades the session only after VPS-password approval', async () => {
    const app = await buildApp({ verifyOsPassword: async () => true, startMetrics: false });
    try {
      const bootstrap = createBootstrapToken();
      const started = await app.inject({ method: 'POST', url: '/api/setup/start', payload: {
        bootstrapToken: bootstrap.token, username: 'owner', password: 'a-long-test-password',
      } });
      expect(started.statusCode).toBe(201);
      const sessionCookieName = 'vps_session';
      const csrfCookieName = 'vps_csrf';
      const sessionCookie = cookieValue(started.headers['set-cookie'], sessionCookieName);
      const csrfCookie = cookieValue(started.headers['set-cookie'], csrfCookieName);
      const cookies = `${sessionCookieName}=${sessionCookie}; ${csrfCookieName}=${csrfCookie}`;
      const setup = started.json() as { secret: string };

      const enrollment = await app.inject({ method: 'GET', url: '/api/setup/enrollment', headers: { cookie: cookies } });
      expect(enrollment.statusCode).toBe(200);
      expect(enrollment.json().secret).toBe(setup.secret);

      const challenge = await app.inject({ method: 'POST', url: '/api/setup/challenge', headers: { cookie: cookies, 'x-csrf-token': csrfCookie }, payload: {} });
      expect(challenge.statusCode).toBe(200);
      const totpCode = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(setup.secret) }).generate();
      const completed = await app.inject({ method: 'POST', url: '/api/setup/complete', headers: { cookie: cookies, 'x-csrf-token': csrfCookie }, payload: {
        nonce: challenge.json().nonce, vpsPassword: 'test-only-password', totpCode,
      } });
      expect(completed.statusCode).toBe(200);
      expect(completed.json().recoveryCodes).toHaveLength(8);
      expect(db.prepare("SELECT status FROM admin_users WHERE username = 'owner'").get()).toEqual({ status: 'active' });

      const reused = await app.inject({ method: 'POST', url: '/api/setup/complete', headers: { cookie: cookies, 'x-csrf-token': csrfCookie }, payload: {
        nonce: challenge.json().nonce, vpsPassword: 'test-only-password', totpCode,
      } });
      expect(reused.statusCode).toBe(403);
      const currentSession = await app.inject({ method: 'GET', url: '/api/auth/session', headers: { cookie: cookies } });
      expect(currentSession.json().scope).toBe('admin');
    } finally {
      await app.close();
    }
  });

  it('does not reveal whether a submitted bootstrap token exists', async () => {
    const app = await buildApp({ startMetrics: false });
    try {
      const response = await app.inject({ method: 'POST', url: '/api/setup/start', payload: {
        bootstrapToken: 'x'.repeat(40), username: 'owner', password: 'a-long-test-password',
      } });
      expect(response.statusCode).toBe(401);
      expect(response.json().error.message).toMatch(/invalid or expired/i);
    } finally {
      await app.close();
    }
  });

  it('binds approvals to one user, action, and parameter hash and allows a single consumption', () => {
    const userId = 'test-user';
    db.prepare(`INSERT INTO admin_users(id, username, password_hash, totp_secret_enc, totp_enabled, status, created_at)
      VALUES (?, ?, ?, ?, 0, 'active', ?)`)
      .run(userId, 'nonce-test', 'hash', 'encrypted', Date.now());
    const parametersHash = sha256('exact parameters');
    const nonce = createActionNonce(userId, 'test.action', parametersHash);
    expect(consumeActionNonce({ nonce, userId, action: 'different.action', parametersHash })).toBe(false);
    expect(consumeActionNonce({ nonce, userId, action: 'test.action', parametersHash: sha256('modified parameters') })).toBe(false);
    expect(consumeActionNonce({ nonce, userId, action: 'test.action', parametersHash })).toBe(true);
    expect(consumeActionNonce({ nonce, userId, action: 'test.action', parametersHash })).toBe(false);
  });
});
