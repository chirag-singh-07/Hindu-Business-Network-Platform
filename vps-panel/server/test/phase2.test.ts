import { describe, expect, it, vi } from 'vitest';
import { parseUfwRules, type ProjectItem } from '../src/inventory.js';
import { OperationsService } from '../src/operations.js';

describe('Phase 2 firewall inventory safety', () => {
  it('marks SSH and panel HTTPS allow rules as protected', () => {
    const rules = parseUfwRules('Status: active\n\n[ 1] 22/tcp                   ALLOW IN    Anywhere\n[ 2] 443/tcp                  ALLOW IN    Anywhere');
    expect(rules).toHaveLength(2);
    expect(rules.every((rule) => rule.protected)).toBe(true);
    expect(rules.every((rule) => !rule.deletable)).toBe(true);
  });

  it('only makes unique exact Anywhere port rules removable', () => {
    const rules = parseUfwRules([
      '[ 1] 3000/tcp                 ALLOW IN    Anywhere',
      '[ 2] 3000/tcp                 ALLOW IN    Anywhere',
      '[ 3] 3001/udp                 DENY IN     192.0.2.0/24',
      '[ 4] 4000:4010/tcp            ALLOW IN    Anywhere',
      '[ 5] 5000/udp                 DENY IN     Anywhere',
      '[ 6] 6000/tcp                 ALLOW IN    Anywhere',
      '[ 7] 6000/tcp (v6)            ALLOW IN    Anywhere (v6)',
    ].join('\n'));
    expect(rules.map((rule) => rule.deletable)).toEqual([false, false, false, false, true, false, false]);
  });

  it('blocks a deny rule for configured SSH before invoking privileged commands', async () => {
    const privileged = vi.fn(async () => ({ code: 0, stdout: '', stderr: '' }));
    const service = new OperationsService(undefined, undefined, privileged);
    await expect(service.execute('firewall.rule.add', { action: 'deny', port: 22, protocol: 'tcp', source: 'Anywhere', comment: 'test' }, 'password'))
      .rejects.toThrow(/configured SSH/i);
    expect(privileged).not.toHaveBeenCalled();
  });

  it('rejects an unavailable project id rather than forwarding it to a command', async () => {
    const projects = { projects: async () => ({ projects: [] as ProjectItem[], warnings: [], sampledAt: Date.now() }) };
    const privileged = vi.fn(async () => ({ code: 0, stdout: '', stderr: '' }));
    const read = vi.fn(async () => ({ code: 0, stdout: '', stderr: '' }));
    const service = new OperationsService(projects as never, read, privileged);
    await expect(service.execute('project.control', { id: 'pm2:1', kind: 'pm2', operation: 'restart' }, 'password'))
      .rejects.toThrow(/no longer available/i);
    expect(read).not.toHaveBeenCalled();
    expect(privileged).not.toHaveBeenCalled();
  });
});
