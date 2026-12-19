import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import websocket from '@fastify/websocket';
import QRCode from 'qrcode';
import { z } from 'zod';
import { ActionError, ActionService, approvalSchema, getApproval, hashParameters } from './actions.js';
import { config } from './config.js';
import { audit, db } from './database.js';
import { MetricsService, metrics as defaultMetrics, type MetricsSample } from './metrics.js';
import { InventoryService } from './inventory.js';
import { OperationsService } from './operations.js';
import { FileManagerService } from './file-manager.js';
import { LogService } from './logs.js';
import { TerminalService } from './terminal.js';
import { BackupService } from './backups.js';
import {
  createActionNonce,
  decryptTotpSecret,
  encryptTotpSecret,
  hashPassword,
  issueSession,
  newTotp,
  randomToken,
  rotateCsrf,
  sha256,
  totpUriForSecret,
  verifyPassword,
  verifyTotp,
} from './security.js';

type AccessLevel = 'public' | 'session-read' | 'read-only' | 'session-write' | 'step-up' | 'setup-step-up';
type PanelSession = { id: string; userId: string; username: string; scope: 'setup' | 'admin'; csrfHash: string; expiresAt: number };
type RouteConfig = { security?: AccessLevel };

declare module 'fastify' {
  interface FastifyContextConfig extends RouteConfig {}
  interface FastifyRequest { panelSession?: PanelSession; approvedAction?: { action: string; result?: unknown }; }
}

const sessionCookie = config.isProduction ? '__Host-vps_session' : 'vps_session';
const csrfCookie = config.isProduction ? '__Host-vps_csrf' : 'vps_csrf';
const cookieOptions = { path: '/', secure: config.isProduction, sameSite: 'strict' as const, maxAge: config.sessionHours * 3600 };
const usernameSchema = z.string().trim().min(3).max(48).regex(/^[a-zA-Z0-9._-]+$/).transform((value) => value.toLowerCase());
const passwordSchema = z.string().min(12).max(128);

type SessionRow = {
  id: string; user_id: string; username: string; scope: 'setup' | 'admin'; csrf_hash: string; expires_at: number;
};

function secureOrigin(request: FastifyRequest): void {
  if (config.isProduction && request.protocol !== 'https') {
    throw new ActionError('HTTPS is required for this request.', 400);
  }
  if (!config.isProduction || request.method === 'GET' || request.method === 'HEAD') return;
  const origin = request.headers.origin;
  if (!origin || origin !== config.PANEL_ORIGIN) throw new ActionError('Request origin is not allowed.', 403);
}

function setSessionCookies(reply: FastifyReply, sessionToken: string, csrf: string): void {
  reply.setCookie(sessionCookie, sessionToken, { ...cookieOptions, httpOnly: true });
  reply.setCookie(csrfCookie, csrf, { ...cookieOptions, httpOnly: false });
}

function clearSessionCookies(reply: FastifyReply): void {
  reply.clearCookie(sessionCookie, { path: '/', secure: config.isProduction, sameSite: 'strict' });
  reply.clearCookie(csrfCookie, { path: '/', secure: config.isProduction, sameSite: 'strict' });
}

function currentSession(request: FastifyRequest): PanelSession | null {
  const token = request.cookies[sessionCookie];
  if (!token) return null;
  const now = Date.now();
  const row = db.prepare(`SELECT s.id, s.user_id, u.username, s.scope, s.csrf_hash, s.expires_at
    FROM sessions s JOIN admin_users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.status IN ('active','enrolling')`).get(sha256(token), now) as SessionRow | undefined;
  if (!row) return null;
  db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?').run(now, row.id);
  return { id: row.id, userId: row.user_id, username: row.username, scope: row.scope, csrfHash: row.csrf_hash, expiresAt: row.expires_at };
}

function requireCsrf(request: FastifyRequest, session: PanelSession): void {
  const cookieValue = request.cookies[csrfCookie];
  const headerValue = request.headers['x-csrf-token'];
  if (!cookieValue || typeof headerValue !== 'string' || cookieValue !== headerValue || sha256(cookieValue) !== session.csrfHash) {
    throw new ActionError('The security token expired. Reload the page and try again.', 403);
  }
}

function assertScope(session: PanelSession, scope: 'admin' | 'setup'): void {
  if (session.scope !== scope) throw new ActionError('This session cannot perform that operation.', 403);
}

function authLockKey(username: string, ip: string): string { return sha256(`${ip}\0${username}`); }
function isAuthLocked(key: string): boolean {
  const row = db.prepare('SELECT locked_until FROM auth_failures WHERE subject_hash = ?').get(key) as { locked_until: number | null } | undefined;
  return Boolean(row?.locked_until && row.locked_until > Date.now());
}
function failAuth(key: string): void {
  const now = Date.now();
  const transaction = db.transaction(() => {
    const row = db.prepare('SELECT failures, window_started_at FROM auth_failures WHERE subject_hash = ?').get(key) as { failures: number; window_started_at: number } | undefined;
    const withinWindow = Boolean(row && now - row.window_started_at < 15 * 60_000);
    const failures = withinWindow ? row!.failures + 1 : 1;
    const start = withinWindow ? row!.window_started_at : now;
    const lockedUntil = failures >= 5 ? now + 15 * 60_000 : null;
    db.prepare(`INSERT INTO auth_failures(subject_hash, failures, window_started_at, locked_until) VALUES(?, ?, ?, ?)
      ON CONFLICT(subject_hash) DO UPDATE SET failures=excluded.failures, window_started_at=excluded.window_started_at, locked_until=excluded.locked_until`)
      .run(key, failures, start, lockedUntil);
  });
  transaction.immediate();
}
function clearAuthFailures(key: string): void { db.prepare('DELETE FROM auth_failures WHERE subject_hash = ?').run(key); }

export type AppOptions = { metrics?: MetricsService; inventory?: InventoryService; operations?: OperationsService; files?: FileManagerService; logs?: LogService; terminal?: TerminalService; backups?: BackupService; verifyOsPassword?: (password: string) => Promise<boolean>; startMetrics?: boolean };

export async function buildApp(options: AppOptions = {}): Promise<FastifyInstance> {
  const metricsService = options.metrics ?? defaultMetrics;
  const inventory = options.inventory ?? new InventoryService();
  const files = options.files ?? new FileManagerService();
  const terminal = options.terminal ?? new TerminalService();
  const backups = options.backups ?? new BackupService(files);
  const operations = options.operations ?? new OperationsService(inventory, undefined, undefined, files, terminal, backups);
  const logService = options.logs ?? new LogService(inventory, files);
  const actions = new ActionService(metricsService, options.verifyOsPassword, operations);
  const app = Fastify({
    logger: {
      level: config.NODE_ENV === 'test' ? 'silent' : 'info',
      redact: { paths: [
        'req.headers.authorization', 'req.headers.cookie', 'req.body.password', 'req.body.vpsPassword',
        'req.body.bootstrapToken', 'req.body.totpCode', 'req.body.recoveryCode', 'req.body.approval.vpsPassword',
        'req.body.approval.totpCode',
      ], censor: '[REDACTED]' },
    },
    trustProxy: ['127.0.0.1', '::1'],
    bodyLimit: 16 * 1024,
    genReqId: () => randomUUID(),
  });
  await app.register(cookie);
  await app.register(helmet, {
    contentSecurityPolicy: { directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
      workerSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'], connectSrc: ["'self'", 'ws:', 'wss:'], frameAncestors: ["'none'"],
      objectSrc: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"],
    } },
    hsts: config.isProduction ? { maxAge: 31_536_000, includeSubDomains: true, preload: true } : false,
  });
  await app.register(rateLimit, { max: 120, timeWindow: '1 minute' });
  await app.register(websocket);

  app.addHook('onRequest', async (request, reply) => {
    if (!request.url.startsWith('/api/')) return;
    reply.header('Cache-Control', 'no-store');
    reply.header('Pragma', 'no-cache');
    if (request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS') secureOrigin(request);
    if (request.url.startsWith('/api/stream/') && config.isProduction && request.headers.origin !== config.PANEL_ORIGIN) {
      throw new ActionError('Request origin is not allowed.', 403);
    }
  });

  app.addHook('preHandler', async (request) => {
    if (!request.url.startsWith('/api/')) return;
    const access: AccessLevel = request.routeOptions.config.security ?? 'step-up';
    if (access === 'public') return;

    const session = currentSession(request);
    if (!session) throw new ActionError('Sign in to continue.', 401);
    request.panelSession = session;
    if (access === 'session-read') return;
    if (access === 'read-only') {
      assertScope(session, 'admin');
      return;
    }
    requireCsrf(request, session);
    if (access === 'session-write') return;
    if (access === 'setup-step-up') {
      assertScope(session, 'setup');
      return;
    }
    assertScope(session, 'admin');
    const approval = getApproval(request);
    request.approvedAction = await actions.authorize(approval, { userId: session.userId, ip: request.ip }, true);
  });

  app.setErrorHandler((error, request, reply) => {
    const statusCode = error && typeof error === 'object' && 'statusCode' in error ? error.statusCode : undefined;
    const status = error instanceof ActionError ? error.statusCode : (typeof statusCode === 'number' && statusCode < 500 ? statusCode : 500);
    if (status >= 500) request.log.error({ requestId: request.id, errorName: error instanceof Error ? error.name : 'unknown' }, 'request failed');
    const message = status >= 500 ? 'The request could not be completed.' : error instanceof Error ? error.message : 'Request failed.';
    return reply.code(status).send({ error: { status, message, requestId: request.id } });
  });

  app.get('/api/health', { config: { security: 'public' } }, async () => ({ status: 'ok', service: 'vps-panel' }));
  app.get('/api/setup/status', { config: { security: 'public' } }, async () => {
    const admin = db.prepare("SELECT COUNT(*) AS count FROM admin_users WHERE status = 'active'").get() as { count: number };
    return { setupRequired: admin.count === 0 };
  });

  app.post('/api/setup/start', { config: { security: 'public', rateLimit: { max: 6, timeWindow: '15 minutes' } } }, async (request, reply) => {
    const parsed = z.object({ bootstrapToken: z.string().min(32).max(100), username: usernameSchema, password: passwordSchema }).strict().safeParse(request.body);
    if (!parsed.success) throw new ActionError('Provide a valid setup token, username, and password of at least 12 characters.', 400);
    const body = parsed.data;
    const active = db.prepare("SELECT COUNT(*) AS count FROM admin_users WHERE status = 'active'").get() as { count: number };
    if (active.count > 0) throw new ActionError('Initial setup is already complete.', 409);
    const token = db.prepare('SELECT expires_at, used_at FROM bootstrap_tokens WHERE token_hash = ?').get(sha256(body.bootstrapToken)) as { expires_at: number; used_at: number | null } | undefined;
    if (!token || token.used_at || token.expires_at < Date.now()) {
      audit({ action: 'setup.bootstrap', target: 'initial administrator', ip: request.ip, outcome: 'failure', reason: 'invalid_bootstrap_token' });
      throw new ActionError('The setup token is invalid or expired. Generate a new token from the server shell.', 401);
    }

    const userId = randomUUID();
    const generated = newTotp(body.username);
    const passwordHash = await hashPassword(body.password);
    const now = Date.now();
    const create = db.transaction(() => {
      const claimed = db.prepare('UPDATE bootstrap_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at >= ?')
        .run(now, sha256(body.bootstrapToken), now);
      if (claimed.changes !== 1) throw new ActionError('The setup token is invalid or expired. Generate a new token from the server shell.', 401);
      const stillUninitialized = db.prepare("SELECT COUNT(*) AS count FROM admin_users WHERE status = 'active'").get() as { count: number };
      if (stillUninitialized.count !== 0) throw new ActionError('Initial setup is already complete.', 409);
      const existing = db.prepare("SELECT id FROM admin_users WHERE status = 'enrolling' ORDER BY created_at LIMIT 1").get() as { id: string } | undefined;
      if (existing) {
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(existing.id);
        db.prepare('DELETE FROM recovery_codes WHERE user_id = ?').run(existing.id);
        db.prepare('UPDATE admin_users SET username = ?, password_hash = ?, totp_secret_enc = ?, totp_enabled = 0, created_at = ? WHERE id = ?')
          .run(body.username, passwordHash, encryptTotpSecret(generated.secret), now, existing.id);
        return existing.id;
      }
      db.prepare(`INSERT INTO admin_users(id, username, password_hash, totp_secret_enc, totp_enabled, status, created_at)
        VALUES(?, ?, ?, ?, 0, 'enrolling', ?)`)
        .run(userId, body.username, passwordHash, encryptTotpSecret(generated.secret), now);
      return userId;
    });
    const accountId = create.immediate();
    const issued = issueSession(accountId, 'setup');
    const csrf = issued.csrf;
    const secret = generated.secret;
    const qrDataUrl = await QRCode.toDataURL(generated.uri, { errorCorrectionLevel: 'M', margin: 1, width: 220 });
    audit({ actorId: accountId, action: 'setup.bootstrap', target: 'initial administrator', ip: request.ip, outcome: 'success' });
    setSessionCookies(reply, issued.token, csrf);
    return reply.code(201).send({ username: body.username, secret, qrDataUrl, issuer: 'VPS Panel', sessionExpiresAt: Date.now() + config.sessionHours * 3_600_000 });
  });

  app.post('/api/setup/challenge', { config: { security: 'session-write' } }, async (request) => {
    const session = request.panelSession!;
    assertScope(session, 'setup');
    const parameters = { userId: session.userId };
    const nonce = createActionNonce(session.userId, 'account.setup', hashParameters(parameters));
    return { nonce, expiresAt: Date.now() + config.actionNonceSeconds * 1000, action: {
      title: 'Complete administrator security setup', target: session.username,
      description: 'Verify your VPS password and authenticator code to activate the first administrator.', destructive: true,
    } };
  });

  app.get('/api/setup/enrollment', { config: { security: 'session-read' } }, async (request) => {
    const session = request.panelSession!;
    assertScope(session, 'setup');
    const row = db.prepare("SELECT totp_secret_enc FROM admin_users WHERE id = ? AND status = 'enrolling'").get(session.userId) as { totp_secret_enc: string } | undefined;
    if (!row) throw new ActionError('Authenticator setup is no longer available. Start setup again.', 409);
    const secret = decryptTotpSecret(row.totp_secret_enc);
    const enrollmentUri = totpUriForSecret(session.username, secret);
    const qrDataUrl = await QRCode.toDataURL(enrollmentUri, { errorCorrectionLevel: 'M', margin: 1, width: 220 });
    return { username: session.username, secret, qrDataUrl };
  });

  app.post('/api/setup/complete', { config: { security: 'setup-step-up' } }, async (request, reply) => {
    const session = request.panelSession!;
    const parsed = z.object({ nonce: z.string().min(32), vpsPassword: z.string().min(1).max(256), totpCode: z.string().length(6) }).strict().safeParse(request.body);
    if (!parsed.success) throw new ActionError('Enter the VPS password and current authenticator code.', 400);
    const approval = approvalSchema.parse({ ...parsed.data, action: 'account.setup', parameters: { userId: session.userId } });
    await actions.authorize(approval, { userId: session.userId, ip: request.ip });

    const codes = Array.from({ length: 8 }, () => randomToken(9).toUpperCase());
    const transaction = db.transaction(() => {
      db.prepare("UPDATE admin_users SET status = 'active', totp_enabled = 1 WHERE id = ? AND status = 'enrolling'").run(session.userId);
      db.prepare('DELETE FROM recovery_codes WHERE user_id = ?').run(session.userId);
      const insert = db.prepare('INSERT INTO recovery_codes(id, user_id, code_hash) VALUES (?, ?, ?)');
      for (const code of codes) insert.run(randomUUID(), session.userId, sha256(code));
      db.prepare("UPDATE sessions SET scope = 'admin' WHERE id = ? AND user_id = ?").run(session.id, session.userId);
    });
    transaction.immediate();
    const csrf = rotateCsrf(session.id);
    reply.setCookie(csrfCookie, csrf, { ...cookieOptions, httpOnly: false });
    audit({ actorId: session.userId, action: 'setup.complete', target: 'initial administrator', ip: request.ip, outcome: 'success' });
    return { user: { username: session.username }, recoveryCodes: codes, message: 'Administrator setup complete. Save these recovery codes now; they will not be shown again.' };
  });

  app.post('/api/auth/login', { config: { security: 'public', rateLimit: { max: 10, timeWindow: '15 minutes' } } }, async (request, reply) => {
    const parsed = z.object({ username: usernameSchema, password: passwordSchema, totpCode: z.string().optional(), recoveryCode: z.string().optional() }).strict().safeParse(request.body);
    if (!parsed.success) throw new ActionError('Enter your username, password, and authenticator code.', 400);
    const { username, password, totpCode, recoveryCode } = parsed.data;
    const key = authLockKey(username, request.ip);
    if (isAuthLocked(key)) throw new ActionError('Too many sign-in attempts. Try again in 15 minutes.', 423);
    const user = db.prepare("SELECT id, username, password_hash, totp_secret_enc FROM admin_users WHERE username = ? AND status = 'active' AND totp_enabled = 1")
      .get(username) as { id: string; username: string; password_hash: string; totp_secret_enc: string } | undefined;
    const passwordOk = user ? await verifyPassword(user.password_hash, password) : false;
    let factorOk = false;
    if (user && passwordOk && totpCode) factorOk = verifyTotp(decryptTotpSecret(user.totp_secret_enc), totpCode);
    if (user && passwordOk && !factorOk && recoveryCode) {
      const row = db.prepare('SELECT id FROM recovery_codes WHERE user_id = ? AND code_hash = ? AND used_at IS NULL').get(user.id, sha256(recoveryCode.toUpperCase())) as { id: string } | undefined;
      if (row) factorOk = db.prepare('UPDATE recovery_codes SET used_at = ? WHERE id = ? AND used_at IS NULL').run(Date.now(), row.id).changes === 1;
    }
    if (!user || !passwordOk || !factorOk) {
      failAuth(key);
      audit({ actorId: user?.id, action: 'auth.login', target: username, ip: request.ip, outcome: 'failure', reason: !passwordOk ? 'invalid_credentials' : 'invalid_second_factor' });
      throw new ActionError('Username, password, or authenticator code is incorrect.', 401);
    }
    clearAuthFailures(key);
    const issued = issueSession(user.id, 'admin');
    db.prepare('UPDATE admin_users SET last_login_at = ? WHERE id = ?').run(Date.now(), user.id);
    setSessionCookies(reply, issued.token, issued.csrf);
    audit({ actorId: user.id, action: 'auth.login', target: 'panel', ip: request.ip, outcome: 'success' });
    return { user: { username: user.username }, csrfToken: issued.csrf };
  });

  app.get('/api/auth/session', { config: { security: 'session-read' } }, async (request) => {
    const session = request.panelSession!;
    return { user: { username: session.username }, scope: session.scope, expiresAt: session.expiresAt };
  });

  app.post('/api/auth/logout', { config: { security: 'session-write' } }, async (request, reply) => {
    const session = request.panelSession!;
    db.prepare('DELETE FROM sessions WHERE id = ?').run(session.id);
    audit({ actorId: session.userId, action: 'auth.logout', target: 'panel', ip: request.ip, outcome: 'success' });
    clearSessionCookies(reply);
    return { message: 'Signed out.' };
  });

  app.get('/api/dashboard', { config: { security: 'read-only' } }, async () => {
    const sample = metricsService.latest() ?? await metricsService.collectNow();
    return { sample, serverTime: Date.now(), timezone: config.PANEL_TIMEZONE, live: Date.now() - sample.sampledAt < 25_000 };
  });

  app.get<{ Querystring: { range?: string } }>('/api/metrics/history', { config: { security: 'read-only' } }, async (request) => {
    const range = z.enum(['1h', '24h', '7d']).default('1h').parse(request.query.range);
    return { range, samples: metricsService.history(range) };
  });

  app.post('/api/actions/challenge', { bodyLimit: 4_500_000, config: { security: 'session-write' } }, async (request) => {
    const session = request.panelSession!;
    assertScope(session, 'admin');
    const body = z.object({ action: z.string(), parameters: z.record(z.string(), z.unknown()).default({}) }).strict().safeParse(request.body);
    if (!body.success) throw new ActionError('Choose a valid action and target.', 400);
    return actions.challenge(session.userId, body.data.action, body.data.parameters);
  });

  app.post('/api/actions/execute', { bodyLimit: 4_500_000 }, async (request) => {
    if (!request.approvedAction) throw new ActionError('Action approval was not completed.', 403);
    return request.approvedAction.result;
  });

  app.get('/api/audit', { config: { security: 'read-only' } }, async () => {
    const rows = db.prepare(`SELECT id, actor_id, action, target, ip_address, outcome, reason_code, occurred_at
      FROM audit_events ORDER BY occurred_at DESC LIMIT 100`).all();
    return { events: rows };
  });

  app.get('/api/projects', { config: { security: 'read-only' } }, async () => inventory.projects());
  app.get('/api/docker', { config: { security: 'read-only' } }, async () => inventory.docker());
  app.get('/api/nginx', { config: { security: 'read-only' } }, async () => operations.nginxSites());
  app.get('/api/nginx/test', { config: { security: 'read-only' } }, async () => operations.testNginx());
  app.get('/api/cron', { config: { security: 'read-only' } }, async () => operations.cronTable());
  app.get('/api/apt', { config: { security: 'read-only' } }, async () => operations.aptPreview());
  app.get('/api/backups', { config: { security: 'read-only' } }, async () => operations.backupList());
  app.get<{ Querystring: { filename?: string } }>('/api/backups/download', { config: { security: 'read-only' } }, async (request, reply) => {
    const query = z.object({ filename: z.string().min(1).max(128) }).strict().parse(request.query);
    const path = await backups.downloadPath(query.filename);
    return reply.type('application/gzip').header('Content-Disposition', `attachment; filename="${query.filename}"`).send(createReadStream(path));
  });
  app.get('/api/ports', { config: { security: 'read-only' } }, async () => inventory.ports());
  app.get('/api/firewall', { config: { security: 'read-only' } }, async () => inventory.firewall());

  app.get('/api/logs/sources', { config: { security: 'read-only' } }, async () => logService.sources());
  app.get<{ Querystring: { source?: string; lines?: string; search?: string } }>('/api/logs/tail', { config: { security: 'read-only' } }, async (request) => {
    const query = z.object({ source: z.string().min(1).max(2048), lines: z.coerce.number().int().min(1).max(1000).default(200), search: z.string().max(200).default('') }).strict().parse(request.query);
    return logService.tail(query.source, query.lines, query.search);
  });
  app.get<{ Querystring: { rootId?: string; path?: string } }>('/api/storage/roots', { config: { security: 'read-only' } }, async () => ({ roots: await files.listRoots() }));
  app.get<{ Querystring: { rootId?: string; path?: string } }>('/api/storage/list', { config: { security: 'read-only' } }, async (request) => {
    const query = z.object({ rootId: z.string().regex(/^root-\d+$/), path: z.string().max(4096).default('') }).strict().parse(request.query);
    return files.listDirectory(query.rootId, query.path);
  });
  app.get<{ Querystring: { rootId?: string; path?: string } }>('/api/storage/read', { config: { security: 'read-only' } }, async (request) => {
    const query = z.object({ rootId: z.string().regex(/^root-\d+$/), path: z.string().min(1).max(4096) }).strict().parse(request.query);
    return files.readText(query.rootId, query.path);
  });
  app.get<{ Querystring: { rootId?: string; path?: string } }>('/api/storage/download', { config: { security: 'read-only' } }, async (request, reply) => {
    const query = z.object({ rootId: z.string().regex(/^root-\d+$/), path: z.string().min(1).max(4096) }).strict().parse(request.query);
    const file = await files.download(query.rootId, query.path);
    const safeName = encodeURIComponent(file.name).replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
    return reply.type('application/octet-stream').header('Content-Disposition', `attachment; filename*=UTF-8''${safeName}`).send(file.content);
  });
  app.get('/api/storage/usage', { config: { security: 'read-only' } }, async () => files.usage());
  app.get('/api/storage/cleanup', { config: { security: 'read-only' } }, async () => operations.cleanupOptions());
  app.get('/api/terminal/status', { config: { security: 'read-only' } }, async () => ({ enabled: terminal.enabled() }));

  app.get('/api/stream/terminal', { websocket: true, config: { security: 'read-only' } }, (socket, request) => {
    let used = false;
    const timer = setTimeout(() => socket.close(1008, 'Terminal approval was not provided.'), 10_000);
    socket.once('message', (raw: Buffer | ArrayBuffer | Buffer[]) => {
      if (used) return;
      used = true;
      clearTimeout(timer);
      const frame = Array.isArray(raw) ? Buffer.concat(raw).toString('utf8') : Buffer.isBuffer(raw) ? raw.toString('utf8') : Buffer.from(raw).toString('utf8');
      if (frame.length > 256) { socket.close(1008, 'Invalid terminal approval.'); return; }
      let ticket = '';
      try {
        const body = z.object({ type: z.literal('authorize'), ticket: z.string().min(32).max(100) }).strict().parse(JSON.parse(frame));
        ticket = body.ticket;
      } catch { socket.close(1008, 'Invalid terminal approval.'); return; }
      void terminal.attach(ticket, request.panelSession!.userId, socket);
    });
    socket.once('close', () => clearTimeout(timer));
  });

  app.get<{ Querystring: { source?: string; lines?: string } }>('/api/stream/logs', { websocket: true, config: { security: 'read-only' } }, async (socket, request) => {
    const query = z.object({ source: z.string().min(1).max(2048), lines: z.coerce.number().int().min(1).max(500).default(200) }).safeParse(request.query);
    if (!query.success) { socket.close(1008, 'Invalid log source.'); return; }
    let stopped = false;
    let polling = false;
    let last: string[] = [];
    let timer: ReturnType<typeof setInterval> | undefined;
    const close = () => { stopped = true; if (timer) clearInterval(timer); };
    socket.once('close', close);
    socket.once('error', close);
    const initial = await logService.tail(query.data.source, query.data.lines).catch(() => null);
    if (!initial) { socket.close(1008, 'Log source is unavailable.'); return; }
    if (stopped || socket.readyState !== 1) return;
    last = initial.lines;
    socket.send(JSON.stringify({ type: 'snapshot', ...initial }));
    timer = setInterval(() => {
      if (polling || stopped || socket.readyState !== 1) return;
      polling = true;
      void logService.tail(query.data.source, query.data.lines).then((current) => {
        if (stopped || socket.readyState !== 1) return;
        let overlap = Math.min(last.length, current.lines.length);
        while (overlap > 0 && !last.slice(-overlap).every((line, index) => line === current.lines[index])) overlap--;
        if (overlap) {
          const appended = current.lines.slice(overlap);
          if (appended.length) socket.send(JSON.stringify({ type: 'append', source: current.source, lines: appended, sampledAt: current.sampledAt }));
        } else if (current.lines.join('\n') !== last.join('\n')) socket.send(JSON.stringify({ type: 'reset', ...current }));
        last = current.lines;
      }).catch(() => { if (!stopped && socket.readyState === 1) socket.send(JSON.stringify({ type: 'warning', message: 'Log source temporarily unavailable.' })); })
        .finally(() => { polling = false; });
    }, 2_000);
  });

  app.get('/api/stream/stats', { websocket: true, config: { security: 'read-only' } }, (socket) => {
    const latest = metricsService.latest();
    if (latest) socket.send(JSON.stringify({ type: 'snapshot', sample: latest }));
    const unsubscribe = metricsService.subscribe((sample: MetricsSample) => {
      if (socket.readyState === 1) socket.send(JSON.stringify({ type: 'sample', sample }));
    });
    socket.once('close', unsubscribe);
    socket.once('error', unsubscribe);
  });

  const staticRoot = resolve(process.cwd(), '../client/dist');
  if (existsSync(staticRoot)) {
    await app.register(fastifyStatic, { root: staticRoot, prefix: '/', decorateReply: true });
    app.setNotFoundHandler(async (request, reply) => {
      if (request.url.startsWith('/api/')) return reply.code(404).send({ error: { status: 404, message: 'Route not found.', requestId: request.id } });
      if (request.method === 'GET') return reply.sendFile('index.html');
      return reply.code(404).send();
    });
  }

  if (options.startMetrics !== false) metricsService.start();
  if (options.startMetrics !== false) backups.start();
  app.addHook('onClose', async () => backups.stop());
  app.addHook('onClose', async () => metricsService.stop());
  return app;
}
