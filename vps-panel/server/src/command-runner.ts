import { spawn } from 'node:child_process';

export type ManagedCommand = 'systemctl' | 'docker' | 'ufw' | 'fail2ban' | 'pm2' | 'journalctl' | 'apt-get' | 'du' | 'find' | 'nginx' | 'crontab' | 'certbot' | 'tar' | 'tee' | 'ln' | 'rm';
export type CommandResult = { code: number; stdout: string; stderr: string };

const commands: Record<ManagedCommand, string> = {
  systemctl: '/usr/bin/systemctl',
  docker: '/usr/bin/docker',
  ufw: '/usr/sbin/ufw',
  fail2ban: '/usr/bin/fail2ban-client',
  pm2: 'pm2',
  journalctl: '/usr/bin/journalctl',
  'apt-get': '/usr/bin/apt-get',
  du: '/usr/bin/du',
  find: '/usr/bin/find',
  nginx: '/usr/sbin/nginx',
  crontab: '/usr/bin/crontab',
  certbot: '/usr/bin/certbot',
  tar: '/usr/bin/tar',
  tee: '/usr/bin/tee',
  ln: '/usr/bin/ln',
  rm: '/usr/bin/rm',
};
const safePath = '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin';

export function runReadCommand(command: ManagedCommand, args: string[], timeoutMs = 5_000): Promise<CommandResult> {
  return runProcess(commands[command], args, undefined, timeoutMs);
}

export function runInputCommand(command: 'crontab', args: string[], input: string, timeoutMs = 10_000): Promise<CommandResult> {
  return runProcess(commands[command], args, undefined, timeoutMs, input);
}

/** Only fixed executables and server-built argv may reach this password-authorized runner. */
export function runPrivilegedCommand(password: string, command: Exclude<ManagedCommand, 'pm2'>, args: string[], timeoutMs = 10_000): Promise<CommandResult> {
  if (process.platform !== 'linux') return Promise.reject(new Error('Privileged operations require Linux.'));
  if (args.some((arg) => arg.length > 256 || /[\0\r\n]/.test(arg))) return Promise.reject(new Error('Invalid command argument.'));
  return (async () => {
    try { return await runProcess('/usr/bin/sudo', ['-S', '-k', '--', commands[command], ...args], password, timeoutMs); }
    finally { await runProcess('/usr/bin/sudo', ['-K'], undefined, 2_000).catch(() => undefined); }
  })();
}

export function runPrivilegedText(password: string, args: string[], content: string, timeoutMs = 10_000): Promise<CommandResult> {
  if (process.platform !== 'linux') return Promise.reject(new Error('Privileged operations require Linux.'));
  if (args.some((arg) => arg.length > 256 || /[\0\r\n]/.test(arg)) || Buffer.byteLength(content) > 64 * 1024) return Promise.reject(new Error('Invalid managed file content.'));
  return (async () => {
    try { return await runProcess('/usr/bin/sudo', ['-S', '-k', '--', commands.tee, ...args], password, 10_000, content); }
    finally { await runProcess('/usr/bin/sudo', ['-K'], undefined, 2_000).catch(() => undefined); }
  })();
}

function runProcess(file: string, args: string[], password: string | undefined, timeoutMs: number, stdinData?: string): Promise<CommandResult> {
  if (process.platform !== 'linux') return Promise.resolve({ code: 127, stdout: '', stderr: 'Linux host required.' });
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {
      shell: false, windowsHide: true, stdio: password === undefined && stdinData === undefined ? ['ignore', 'pipe', 'pipe'] : ['pipe', 'pipe', 'pipe'],
      env: { PATH: safePath, LANG: 'C', LC_ALL: 'C' },
    });
    const secret = password === undefined && stdinData === undefined ? undefined : Buffer.from(password === undefined ? stdinData! : `${password}\n${stdinData ?? ''}`, 'utf8');
    let stdout = '';
    let stderr = '';
    let settled = false;
    const finish = (result?: CommandResult, error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      secret?.fill(0);
      if (error) reject(error);
      else resolve(result ?? { code: 1, stdout: '', stderr: '' });
    };
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      finish(undefined, new Error('Managed command timed out.'));
    }, timeoutMs);
    if (!child.stdout || !child.stderr || (secret && !child.stdin)) return finish(undefined, new Error('Managed command streams are unavailable.'));
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
      if (stdout.length + stderr.length > 256 * 1024) {
        child.kill('SIGKILL');
        finish(undefined, new Error('Managed command output exceeded its limit.'));
      }
    });
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
      if (stdout.length + stderr.length > 256 * 1024) {
        child.kill('SIGKILL');
        finish(undefined, new Error('Managed command output exceeded its limit.'));
      }
    });
    child.once('error', () => finish({ code: 127, stdout: '', stderr: 'Command is unavailable.' }));
    child.once('close', (code) => finish({ code: code ?? 1, stdout, stderr }));
    child.stdin?.once('error', () => finish({ code: 1, stdout: '', stderr: 'Command input was unavailable.' }));
    if (secret) child.stdin!.end(secret, () => secret.fill(0));
  });
}
