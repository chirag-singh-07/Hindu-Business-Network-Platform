import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { chmod, lstat, mkdir, rm, statfs, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { config } from './config.js';
import { db, audit } from './database.js';
import { ActionError } from './errors.js';
import { FileManagerService } from './file-manager.js';
import { runPrivilegedCommand, runReadCommand } from './command-runner.js';

export type BackupSchedule = { enabled: boolean; rootId: string; path: string; time: string };
type Manifest = { filename: string; rootId: string; path: string; createdAt: number; signature: string };
const scheduleSchema = (value: unknown): BackupSchedule | null => {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  if (typeof item.enabled !== 'boolean' || typeof item.rootId !== 'string' || typeof item.path !== 'string' || typeof item.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time)) return null;
  return { enabled: item.enabled, rootId: item.rootId, path: item.path, time: item.time };
};

export class BackupService {
  private scheduleTimer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly files = new FileManagerService()) {}

  async list() {
    const rows = db.prepare('SELECT filename, root_id, relative_path, created_at, size_bytes FROM backup_records ORDER BY created_at DESC LIMIT 100').all() as { filename: string; root_id: string; relative_path: string; created_at: number; size_bytes: number }[];
    let rootAvailable = false;
    try { const info = await lstat(config.backupRoot); rootAvailable = info.isDirectory() && !info.isSymbolicLink(); } catch { /* Not created until a backup is requested. */ }
    const backups = [];
    for (const item of rows) {
      if (!/^hbn-[a-f0-9-]{36}\.tar\.gz$/.test(item.filename)) continue;
      const path = resolve(config.backupRoot, item.filename);
      const info = await lstat(path).catch(() => null);
      if (info?.isFile() && !info.isSymbolicLink()) backups.push({ filename: item.filename, rootId: item.root_id, path: item.relative_path, createdAt: item.created_at, sizeBytes: info.size, available: true });
    }
    return { backups, backupRoot: config.backupRoot, backupRootAvailable: rootAvailable, timezone: config.PANEL_TIMEZONE, schedule: this.getSchedule() };
  }

  getSchedule(): BackupSchedule | null {
    const row = db.prepare("SELECT setting_value FROM panel_settings WHERE setting_key = 'backup_schedule'").get() as { setting_value: string } | undefined;
    if (!row) return null;
    try { return scheduleSchema(JSON.parse(row.setting_value)); } catch { return null; }
  }

  setSchedule(schedule: BackupSchedule): void {
    const parsed = scheduleSchema(schedule);
    if (!parsed) throw new ActionError('The backup schedule is invalid.', 400);
    db.prepare(`INSERT INTO panel_settings(setting_key, setting_value, updated_at) VALUES('backup_schedule', ?, ?)
      ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value, updated_at=excluded.updated_at`).run(JSON.stringify(parsed), Date.now());
  }

  start(): void {
    if (this.scheduleTimer) return;
    this.scheduleTimer = setInterval(() => { void this.runScheduled().catch(() => undefined); }, 30_000);
    this.scheduleTimer.unref();
    void this.runScheduled().catch(() => undefined);
  }

  stop(): void { if (this.scheduleTimer) clearInterval(this.scheduleTimer); this.scheduleTimer = undefined; }

  async create(rootId: string, path: string, actorId?: string) {
    const target = await this.files.resolvePath(rootId, path);
    const root = await this.ensureRoot(false);
    const measured = await runReadCommand('du', ['--bytes', '--summarize', '--', target.absolute], 60_000);
    const sourceBytes = Number(measured.stdout.trim().split(/\s+/, 1)[0]);
    if (measured.code !== 0 || !Number.isSafeInteger(sourceBytes) || sourceBytes < 0 || sourceBytes > 10 * 1024 ** 3) {
      throw new ActionError('The selected folder could not be measured or exceeds the 10 GiB backup limit.', 400);
    }
    const filesystem = await statfs(root);
    const availableBytes = Number(filesystem.bavail) * Number(filesystem.bsize);
    if (!Number.isSafeInteger(availableBytes) || availableBytes < sourceBytes * 1.2 + 100 * 1024 ** 2) {
      throw new ActionError('There is not enough free space for a safe local backup.', 400);
    }
    const filename = `hbn-${randomUUID()}.tar.gz`;
    const archive = resolve(root, filename);
    const scratch = resolve(root, `.tmp-${randomUUID()}`);
    const createdAt = Date.now();
    const unsigned = { filename, rootId, path: target.relativePath, createdAt };
    const signature = createHmac('sha256', config.encryptionKey).update(JSON.stringify(unsigned)).digest('hex');
    const manifest: Manifest = { ...unsigned, signature };
    await mkdir(scratch, { recursive: false, mode: 0o700 });
    try {
      await db.backup(resolve(scratch, 'panel.sqlite'));
      await writeFile(resolve(scratch, 'manifest.json'), JSON.stringify(manifest), { mode: 0o600, flag: 'wx' });
      const args = ['--create', '--gzip', '--file', archive, '--directory', dirname(target.absolute), `./${basename(target.absolute)}`, '--directory', scratch, './panel.sqlite', './manifest.json'];
      const result = await runReadCommand('tar', args, 20 * 60_000);
      if (result.code !== 0) throw new ActionError('The backup archive could not be created. Confirm the panel account can read the selected folder.', 400);
      const info = await lstat(archive);
      await chmod(archive, 0o600);
      db.prepare('INSERT INTO backup_records(filename, root_id, relative_path, created_at, size_bytes) VALUES(?, ?, ?, ?, ?)')
        .run(filename, rootId, target.relativePath, createdAt, info.size);
      const expired = db.prepare('SELECT filename FROM backup_records WHERE root_id = ? AND relative_path = ? ORDER BY created_at DESC LIMIT -1 OFFSET 7').all(rootId, target.relativePath) as { filename: string }[];
      for (const old of expired) {
        if (!/^hbn-[a-f0-9-]{36}\.tar\.gz$/.test(old.filename)) continue;
        await rm(resolve(root, old.filename), { force: true });
        db.prepare('DELETE FROM backup_records WHERE filename = ?').run(old.filename);
      }
      if (actorId) audit({ actorId, action: 'backup.create', target: `${rootId}:${target.relativePath}`, outcome: 'success' });
      return { message: 'Backup created. It contains the selected folder and a SQLite panel database snapshot.', filename, sizeBytes: info.size };
    } catch (error) {
      await rm(archive, { force: true }).catch(() => undefined);
      if (actorId) audit({ actorId, action: 'backup.create', target: `${rootId}:${target.relativePath}`, outcome: 'failure', reason: 'backup_failed' });
      throw error;
    } finally { await rm(scratch, { recursive: true, force: true }); }
  }

  async restore(filename: string, password: string) {
    const record = this.record(filename);
    const root = await this.ensureRoot(false);
    const archive = resolve(root, filename);
    const archiveStat = await lstat(archive).catch(() => null);
    if (!archiveStat?.isFile() || archiveStat.isSymbolicLink()) throw new ActionError('The selected backup is unavailable.', 404);
    const [manifestResult, listing, verbose] = await Promise.all([
      runReadCommand('tar', ['--extract', '--to-stdout', '--gzip', '--file', archive, './manifest.json']),
      runReadCommand('tar', ['--list', '--gzip', '--file', archive], 30_000),
      runReadCommand('tar', ['--list', '--verbose', '--gzip', '--file', archive], 30_000),
    ]);
    if (manifestResult.code !== 0 || listing.code !== 0 || verbose.code !== 0) throw new ActionError('The selected backup could not be inspected.', 400);
    let manifest: Manifest;
    try { manifest = JSON.parse(manifestResult.stdout) as Manifest; } catch { throw new ActionError('The backup manifest is invalid.', 400); }
    const unsigned = { filename: manifest.filename, rootId: manifest.rootId, path: manifest.path, createdAt: manifest.createdAt };
    const expected = createHmac('sha256', config.encryptionKey).update(JSON.stringify(unsigned)).digest('hex');
    if (manifest.filename !== filename || manifest.rootId !== record.root_id || manifest.path !== record.relative_path || !/^[a-f0-9]{64}$/.test(manifest.signature) || !timingSafeEqual(Buffer.from(expected), Buffer.from(manifest.signature))) throw new ActionError('The backup does not match its signed manifest.', 403);
    const target = await this.files.resolvePath(record.root_id, record.relative_path);
    const expectedName = basename(target.absolute);
    const entries = listing.stdout.split(/\r?\n/).filter(Boolean).map((entry) => entry.replace(/^\.\//, ''));
    if (entries.length > 100_000 || !entries.includes('panel.sqlite') || !entries.includes('manifest.json') || !entries.some((entry) => entry === expectedName || entry.startsWith(`${expectedName}/`)) || entries.some((entry) => entry.startsWith('/') || entry.split('/').includes('..') || !['panel.sqlite', 'manifest.json', expectedName].some((base) => entry === base || entry.startsWith(`${base}/`))) || verbose.stdout.split(/\r?\n/).some((line) => /^[bclpsh]/.test(line))) {
      throw new ActionError('The backup contains unexpected paths or symbolic links and was not restored.', 403);
    }
    const result = await runPrivilegedCommand(password, 'tar', ['--extract', '--gzip', '--file', archive, '--directory', dirname(target.absolute), '--no-same-owner', '--no-same-permissions', `--owner=${process.getuid?.() ?? 0}`, `--group=${process.getgid?.() ?? 0}`, `./${expectedName}`], 20 * 60_000);
    if (result.code !== 0) throw new ActionError('The selected folder could not be restored. Check its permissions and available disk space.', 400);
    return { message: 'Backup files restored over the selected folder. Existing files not present in the archive were left in place.', target: `${record.root_id}:${record.relative_path}` };
  }

  async downloadPath(filename: string): Promise<string> {
    this.record(filename);
    const root = await this.ensureRoot();
    const path = resolve(root, filename);
    if (!path.startsWith(`${root}/`)) throw new ActionError('The backup path is invalid.', 400);
    const info = await lstat(path).catch(() => null);
    if (!info?.isFile() || info.isSymbolicLink() || info.size > 20 * 1024 ** 3) throw new ActionError('The selected backup is unavailable or too large to download.', 404);
    return path;
  }

  private record(filename: string) {
    if (!/^hbn-[a-f0-9-]{36}\.tar\.gz$/.test(filename)) throw new ActionError('Choose a valid backup.', 400);
    const record = db.prepare('SELECT filename, root_id, relative_path, created_at FROM backup_records WHERE filename = ?').get(filename) as { filename: string; root_id: string; relative_path: string; created_at: number } | undefined;
    if (!record) throw new ActionError('The selected backup is not in the panel backup list.', 404);
    return record;
  }

  private async ensureRoot(create = true): Promise<string> {
    if (create) await mkdir(config.backupRoot, { recursive: true, mode: 0o700 });
    const info = await lstat(config.backupRoot);
    if (!info.isDirectory() || info.isSymbolicLink()) throw new ActionError('The configured backup destination must be a real directory.', 403);
    await chmod(config.backupRoot, 0o700).catch(() => undefined);
    return config.backupRoot;
  }

  private async runScheduled() {
    const schedule = this.getSchedule();
    if (!schedule?.enabled) return;
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: config.PANEL_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    const date = `${get('year')}-${get('month')}-${get('day')}`;
    if (`${get('hour')}:${get('minute')}` !== schedule.time) return;
    const previous = db.prepare("SELECT setting_value FROM panel_settings WHERE setting_key = 'backup_last_date'").get() as { setting_value: string } | undefined;
    if (previous?.setting_value === date) return;
    db.prepare(`INSERT INTO panel_settings(setting_key, setting_value, updated_at) VALUES('backup_last_date', ?, ?)
      ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value, updated_at=excluded.updated_at`).run(date, Date.now());
    try { await this.create(schedule.rootId, schedule.path); }
    catch { audit({ action: 'backup.schedule', target: `${schedule.rootId}:${schedule.path}`, outcome: 'failure', reason: 'scheduled_backup_failed' }); }
  }
}
