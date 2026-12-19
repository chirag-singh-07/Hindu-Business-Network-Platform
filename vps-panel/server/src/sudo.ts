import { spawn } from 'node:child_process';

/** Authenticate the service account's OS password without retaining sudo's timestamp. */
export function verifyVpsPassword(password: string): Promise<boolean> {
  if (process.platform !== 'linux') return Promise.resolve(false);
  const child = spawn('/usr/bin/sudo', ['-S', '-k', '-v'], {
    shell: false,
    windowsHide: true,
    stdio: ['pipe', 'ignore', 'ignore'],
    env: { PATH: '/usr/sbin:/usr/bin:/sbin:/bin', LANG: 'C' },
  });
  const secret = Buffer.from(`${password}\n`, 'utf8');
  let settled = false;
  return new Promise((resolve) => {
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      secret.fill(0);
      resolve(ok);
    };
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      finish(false);
    }, 5_000);
    child.once('error', () => finish(false));
    child.once('close', (code) => {
      if (code !== 0) return finish(false);
      const cleanup = spawn('/usr/bin/sudo', ['-K'], {
        shell: false, windowsHide: true, stdio: 'ignore',
        env: { PATH: '/usr/sbin:/usr/bin:/sbin:/bin', LANG: 'C' },
      });
      cleanup.once('error', () => finish(false));
      cleanup.once('close', (cleanupCode) => finish(cleanupCode === 0));
    });
    child.stdin.once('error', () => finish(false));
    child.stdin.end(secret, () => secret.fill(0));
  });
}
