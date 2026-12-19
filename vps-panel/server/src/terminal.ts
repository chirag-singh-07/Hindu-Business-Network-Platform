import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { WebSocket } from '@fastify/websocket';
import type { IPty } from 'node-pty';
import { audit, db } from './database.js';
import { ActionError } from './errors.js';

const idleTimeoutMs = 5 * 60_000;
const ticketTimeoutMs = 60_000;
const terminalEnabled = () => db.prepare("SELECT setting_value FROM panel_settings WHERE setting_key = 'terminal_enabled'").get() as { setting_value: string } | undefined;

type Ticket = { userId: string; expiresAt: number };

export class TerminalService {
  private readonly tickets = new Map<string, Ticket>();
  private readonly sessions = new Set<(reason: string) => void>();
  private readonly activeUsers = new Set<string>();

  enabled(): boolean { return terminalEnabled()?.setting_value === 'true'; }

  setEnabled(enabled: boolean): void {
    db.prepare(`INSERT INTO panel_settings(setting_key, setting_value, updated_at) VALUES('terminal_enabled', ?, ?)
      ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value, updated_at=excluded.updated_at`).run(String(enabled), Date.now());
    if (!enabled) for (const close of [...this.sessions]) close('disabled_by_admin');
  }

  issueTicket(userId: string): { ticket: string; expiresAt: number } {
    if (!this.enabled()) throw new ActionError('Enable the terminal in Settings first.', 409);
    if (this.activeUsers.has(userId) || [...this.tickets.values()].some((value) => value.userId === userId && value.expiresAt > Date.now())) throw new ActionError('Only one terminal session may be open for this administrator.', 409);
    const ticket = randomBytes(32).toString('base64url');
    const expiresAt = Date.now() + ticketTimeoutMs;
    this.tickets.set(ticket, { userId, expiresAt });
    for (const [key, value] of this.tickets) if (value.expiresAt <= Date.now()) this.tickets.delete(key);
    return { ticket, expiresAt };
  }

  async attach(ticket: string, userId: string, socket: WebSocket): Promise<void> {
    const issued = this.tickets.get(ticket);
    this.tickets.delete(ticket);
    if (!issued || issued.expiresAt < Date.now() || issued.userId !== userId || !this.enabled()) {
      socket.close(1008, 'Terminal ticket is invalid or expired.');
      return;
    }
    if (process.platform !== 'linux') { socket.close(1011, 'Terminal is only available on Linux.'); return; }
    const shell = ['/bin/bash', '/bin/sh'].find((path) => existsSync(path));
    if (!shell) { socket.close(1011, 'No supported shell is installed.'); return; }
    let pty: IPty;
    try {
      const nativePty = await import('node-pty');
      pty = nativePty.spawn(shell, shell === '/bin/bash' ? ['--login'] : [], {
        name: 'xterm-256color', cols: 100, rows: 30, cwd: process.env.HOME || '/tmp',
        env: { PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', HOME: process.env.HOME || '/tmp', USER: process.env.USER || 'hbn-panel', LOGNAME: process.env.USER || 'hbn-panel', TERM: 'xterm-256color', LANG: 'C.UTF-8' },
      });
    } catch {
      socket.close(1011, 'The terminal process could not start.');
      return;
    }

    let closed = false;
    let idleTimer: ReturnType<typeof setTimeout>;
    const sessionId = randomBytes(12).toString('hex');
    this.activeUsers.add(userId);
    const finish = (reason: string) => {
      if (closed) return;
      closed = true;
      this.sessions.delete(finish);
      this.activeUsers.delete(userId);
      clearTimeout(idleTimer);
      try { pty.kill(); } catch { /* Already exited. */ }
      audit({ actorId: userId, action: 'terminal.end', target: sessionId, outcome: 'success', reason });
      if (socket.readyState === 1) socket.close(1000, reason);
    };
    this.sessions.add(finish);
    const refreshIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => finish('idle_timeout'), idleTimeoutMs);
    };
    audit({ actorId: userId, action: 'terminal.start', target: sessionId, outcome: 'success' });
    refreshIdle();
    pty.onData((data) => {
      if (!closed && socket.readyState === 1) {
        for (let offset = 0; offset < data.length; offset += 16_000) socket.send(JSON.stringify({ type: 'output', data: data.slice(offset, offset + 16_000) }));
      }
    });
    pty.onExit(({ exitCode }) => finish(`process_exit_${exitCode}`));
    socket.on('message', (raw: Buffer | ArrayBuffer | Buffer[]) => {
      if (closed) return;
      const frame = rawText(raw);
      if (frame.length > 16_384) { finish('input_limit'); return; }
      let message: unknown;
      try { message = JSON.parse(frame); } catch { finish('invalid_frame'); return; }
      if (!message || typeof message !== 'object' || !('type' in message)) { finish('invalid_frame'); return; }
      if (message.type === 'input' && 'data' in message && typeof message.data === 'string' && message.data.length <= 16_000) {
        refreshIdle();
        pty.write(message.data);
      } else if (message.type === 'resize' && 'cols' in message && 'rows' in message && Number.isInteger(message.cols) && Number.isInteger(message.rows)) {
        const cols = Math.max(20, Math.min(300, Number(message.cols)));
        const rows = Math.max(5, Math.min(120, Number(message.rows)));
        refreshIdle();
        pty.resize(cols, rows);
      } else finish('invalid_frame');
    });
    socket.once('close', () => finish('client_closed'));
    socket.once('error', () => finish('socket_error'));
  }
}

function rawText(raw: Buffer | ArrayBuffer | Buffer[]): string {
  if (Array.isArray(raw)) return Buffer.concat(raw).toString('utf8');
  return Buffer.isBuffer(raw) ? raw.toString('utf8') : Buffer.from(raw).toString('utf8');
}
