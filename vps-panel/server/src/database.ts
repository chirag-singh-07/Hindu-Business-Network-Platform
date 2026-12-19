import Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import { chmodSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from './config.js';

process.umask(0o077);
mkdirSync(dirname(config.databasePath), { recursive: true, mode: 0o700 });
try { chmodSync(dirname(config.databasePath), 0o700); } catch { /* Windows development uses ACLs. */ }

export const db = new Database(config.databasePath);
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
  CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    totp_secret_enc TEXT NOT NULL,
    totp_enabled INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK(status IN ('enrolling','active')),
    created_at INTEGER NOT NULL,
    last_login_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS bootstrap_tokens (
    token_hash TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL,
    used_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    csrf_hash TEXT NOT NULL,
    user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    scope TEXT NOT NULL CHECK(scope IN ('setup','admin')),
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id, expires_at);
  CREATE TABLE IF NOT EXISTS recovery_codes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    used_at INTEGER
  );
  CREATE TABLE IF NOT EXISTS action_nonces (
    nonce_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    parameters_hash TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    consumed_at INTEGER
  );
  CREATE INDEX IF NOT EXISTS action_nonces_expiry_idx ON action_nonces(expires_at);
  CREATE TABLE IF NOT EXISTS action_failures (
    user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    failures INTEGER NOT NULL,
    window_started_at INTEGER NOT NULL,
    locked_until INTEGER,
    PRIMARY KEY(user_id)
  );
  CREATE TABLE IF NOT EXISTS auth_failures (
    subject_hash TEXT PRIMARY KEY,
    failures INTEGER NOT NULL,
    window_started_at INTEGER NOT NULL,
    locked_until INTEGER
  );
  CREATE TABLE IF NOT EXISTS audit_events (
    id TEXT PRIMARY KEY,
    actor_id TEXT,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    ip_address TEXT,
    outcome TEXT NOT NULL CHECK(outcome IN ('success','failure')),
    reason_code TEXT,
    occurred_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS audit_events_time_idx ON audit_events(occurred_at DESC);
  CREATE TABLE IF NOT EXISTS metric_samples (
    sampled_at INTEGER PRIMARY KEY,
    cpu_percent REAL NOT NULL,
    cpu_cores TEXT NOT NULL,
    memory_used INTEGER NOT NULL,
    memory_total INTEGER NOT NULL,
    swap_used INTEGER NOT NULL,
    swap_total INTEGER NOT NULL,
    load_1 REAL NOT NULL,
    load_5 REAL NOT NULL,
    load_15 REAL NOT NULL,
    uptime_seconds INTEGER NOT NULL,
    network_rx_bytes INTEGER NOT NULL,
    network_tx_bytes INTEGER NOT NULL,
    network_rx_per_sec REAL NOT NULL,
    network_tx_per_sec REAL NOT NULL,
    disks TEXT NOT NULL,
    host TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS panel_settings (
    setting_key TEXT PRIMARY KEY,
    setting_value TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS backup_records (
    filename TEXT PRIMARY KEY,
    root_id TEXT NOT NULL,
    relative_path TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    size_bytes INTEGER NOT NULL
  );
`);
try { chmodSync(config.databasePath, 0o600); } catch { /* Windows development uses ACLs. */ }

export function audit(input: {
  actorId?: string | undefined;
  action: string;
  target?: string | undefined;
  ip?: string | undefined;
  outcome: 'success' | 'failure';
  reason?: string | undefined;
}): void {
  db.prepare(`INSERT INTO audit_events(id, actor_id, action, target, ip_address, outcome, reason_code, occurred_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(randomUUID(), input.actorId ?? null, input.action, input.target ?? 'system', input.ip ?? null, input.outcome, input.reason ?? null, Date.now());
}
