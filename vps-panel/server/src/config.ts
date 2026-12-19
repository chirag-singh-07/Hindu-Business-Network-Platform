import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

for (const envPath of [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../.env')]) {
  if (existsSync(envPath)) {
    process.loadEnvFile(envPath);
    break;
  }
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4030),
  DATABASE_PATH: z.string().default('./data/vps-panel.sqlite'),
  PANEL_ENCRYPTION_KEY: z.string().regex(/^[a-fA-F0-9]{64}$/, 'must be 32 random bytes encoded as 64 hex characters'),
  PANEL_ORIGIN: z.string().url().default('http://127.0.0.1:4173'),
  PANEL_TIMEZONE: z.string().default('Asia/Kolkata'),
  TELEGRAM_BOT_TOKEN: z.string().default(''),
  TELEGRAM_CHAT_ID: z.string().default(''),
  SSH_PORT: z.coerce.number().int().min(1).max(65535).default(22),
  PANEL_HTTPS_PORT: z.coerce.number().int().min(1).max(65535).default(443),
  PANEL_FILE_ROOTS: z.string().default('/srv,/var/log'),
  PANEL_BACKUP_ROOT: z.string().default('/var/backups/hbn-vps-panel'),
  PANEL_ALERT_CPU_PERCENT: z.coerce.number().int().min(50).max(100).default(90),
  PANEL_ALERT_MEMORY_PERCENT: z.coerce.number().int().min(50).max(100).default(90),
  PANEL_ALERT_DISK_PERCENT: z.coerce.number().int().min(50).max(100).default(90),
  PANEL_ALERT_SERVICES: z.string().default(''),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  const details = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
  throw new Error(`Invalid VPS panel environment: ${details}`);
}

export const config = {
  ...result.data,
  encryptionKey: Buffer.from(result.data.PANEL_ENCRYPTION_KEY, 'hex'),
  databasePath: resolve(process.cwd(), result.data.DATABASE_PATH),
  isProduction: result.data.NODE_ENV === 'production',
  sessionHours: 8,
  actionNonceSeconds: 60,
  actionLockoutMinutes: 15,
  actionFailureLimit: 5,
  metricIntervalMs: 10_000,
  metricRetentionDays: 7,
  fileRoots: result.data.PANEL_FILE_ROOTS.split(',').map((root) => root.trim()).filter(Boolean),
  backupRoot: resolve(result.data.PANEL_BACKUP_ROOT),
  alertServices: result.data.PANEL_ALERT_SERVICES.split(',').map((name) => name.trim()).filter((name) => /^[A-Za-z0-9_.@:-]+\.service$/.test(name)),
};
