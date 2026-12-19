import { config } from './config.js';
import { db } from './database.js';
import type { MetricsSample } from './metrics.js';
import { runReadCommand } from './command-runner.js';
let lastServicesCheckedAt = 0;

/** Best-effort security alert. Never logs the Telegram URL, token, response body, or message. */
export async function sendActionLockoutAlert(): Promise<void> {
  if (!config.TELEGRAM_BOT_TOKEN || !config.TELEGRAM_CHAT_ID) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4_000);
  try {
    const response = await fetch(`https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST', signal: controller.signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: config.TELEGRAM_CHAT_ID, text: 'VPS Panel: repeated step-up authentication failures caused a 15-minute action lockout. Review the audit log.' }),
    });
    if (!response.ok) process.stderr.write('VPS Panel security alert delivery failed.\n');
  } catch {
    process.stderr.write('VPS Panel security alert delivery failed.\n');
  } finally {
    clearTimeout(timer);
  }
}

/** Environment-selected thresholds. Alerts are deduplicated for 30 minutes per condition. */
export async function evaluateSystemAlerts(sample: MetricsSample): Promise<void> {
  const conditions: string[] = [];
  if (sample.cpuPercent >= config.PANEL_ALERT_CPU_PERCENT) conditions.push(`CPU usage is ${Math.round(sample.cpuPercent)}%`);
  const memory = sample.memoryTotal ? sample.memoryUsed / sample.memoryTotal * 100 : 0;
  if (memory >= config.PANEL_ALERT_MEMORY_PERCENT) conditions.push(`Memory usage is ${Math.round(memory)}%`);
  for (const disk of sample.disks) if (disk.percent >= config.PANEL_ALERT_DISK_PERCENT) conditions.push(`Disk ${disk.mount} usage is ${Math.round(disk.percent)}%`);
  if (Date.now() - lastServicesCheckedAt >= 60_000) {
    lastServicesCheckedAt = Date.now();
    for (const service of config.alertServices) {
      const result = await runReadCommand('systemctl', ['is-active', '--quiet', service], 3_000).catch(() => ({ code: 1, stdout: '', stderr: '' }));
      if (result.code !== 0) conditions.push(`Service ${service} is not active`);
    }
  }
  for (const message of conditions) {
    const key = `alert:${message}`;
    const previous = db.prepare('SELECT updated_at FROM panel_settings WHERE setting_key = ?').get(key) as { updated_at: number } | undefined;
    if (previous && Date.now() - previous.updated_at < 30 * 60_000) continue;
    db.prepare(`INSERT INTO panel_settings(setting_key, setting_value, updated_at) VALUES(?, 'sent', ?)
      ON CONFLICT(setting_key) DO UPDATE SET setting_value='sent', updated_at=excluded.updated_at`).run(key, Date.now());
    await sendSystemAlert(message);
  }
}

async function sendSystemAlert(message: string): Promise<void> {
  if (!config.TELEGRAM_BOT_TOKEN || !config.TELEGRAM_CHAT_ID) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4_000);
  try {
    const response = await fetch(`https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST', signal: controller.signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: config.TELEGRAM_CHAT_ID, text: `VPS Panel alert: ${message}. Review the host dashboard.` }),
    });
    if (!response.ok) process.stderr.write('VPS Panel system alert delivery failed.\n');
  } catch { process.stderr.write('VPS Panel system alert delivery failed.\n'); }
  finally { clearTimeout(timer); }
}
