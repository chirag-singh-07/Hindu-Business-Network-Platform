import { config } from './config.js';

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
