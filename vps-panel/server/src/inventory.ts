import { createHash } from 'node:crypto';
import * as net from 'node:net';
import si from 'systeminformation';
import { config } from './config.js';
import { runReadCommand } from './command-runner.js';

export type ProjectKind = 'pm2' | 'systemd' | 'docker';
export type ProjectItem = {
  id: string; kind: ProjectKind; name: string; status: string; pid: number | null;
  cpuPercent: number | null; memoryBytes: number | null; uptimeSeconds: number | null;
  restarts: number | null; workingDirectory: string | null; ports: number[]; image?: string;
};
export type ListenerItem = {
  id: string; protocol: string; address: string; port: number; pid: number | null;
  process: string; exposure: 'local' | 'public' | 'private'; warning: boolean; projectName: string | null;
};
export type FirewallRule = { id: number; fingerprint: string; summary: string; action: string; ports: number[]; protected: boolean; port: number | null; protocol: string; deletable: boolean };

const privateUnits = new Set(['ssh.service', 'ssh.socket', 'sshd.service', 'nginx.service', 'ufw.service', 'fail2ban.service', 'docker.service']);

export class InventoryService {
  async projects(): Promise<{ projects: ProjectItem[]; warnings: string[]; sampledAt: number }> {
    if (process.platform !== 'linux') return { projects: [], warnings: ['Project discovery is available on Linux hosts.'], sampledAt: Date.now() };
    const [processData, pm2Result, dockerResult, unitsResult, connections] = await Promise.all([
      si.processes().catch(() => ({ list: [] as Awaited<ReturnType<typeof si.processes>>['list'] })),
      runReadCommand('pm2', ['jlist']),
      runReadCommand('docker', ['ps', '--all', '--no-trunc', '--format', '{{json .}}']),
      runReadCommand('systemctl', ['list-units', '--type=service', '--all', '--no-legend', '--no-pager']),
      si.networkConnections().catch(() => []),
    ]);
    const processByPid = new Map(processData.list.map((process) => [process.pid, process]));
    const projectPorts = new Map<number, Set<number>>();
    for (const connection of connections) {
      if (connection.state !== 'LISTEN' || connection.pid === null) continue;
      const port = Number(connection.localPort);
      if (!Number.isInteger(port) || port < 1 || port > 65535) continue;
      const ports = projectPorts.get(connection.pid) ?? new Set<number>(); ports.add(port); projectPorts.set(connection.pid, ports);
    }
    const projects: ProjectItem[] = [];
    const warnings: string[] = [];

    if (pm2Result.code === 0) {
      try {
        const entries = JSON.parse(pm2Result.stdout) as Pm2Process[];
        for (const entry of entries.slice(0, 100)) {
          const id = Number(entry.pm_id); if (!Number.isInteger(id) || id < 0) continue;
          const pid = positiveInt(entry.pid);
          const process = pid === null ? undefined : processByPid.get(pid);
          projects.push({
            id: `pm2:${id}`, kind: 'pm2', name: safeText(entry.name, `PM2 ${id}`),
            status: safeText(entry.pm2_env?.status, 'unknown'), pid,
            cpuPercent: finiteOrNull(entry.monit?.cpu) ?? (process ? finiteOrNull(process.cpu) : null),
            memoryBytes: finiteOrNull(entry.monit?.memory) ?? (process ? finiteOrNull(process.memRss) : null),
            uptimeSeconds: elapsedSeconds(entry.pm2_env?.pm_uptime), restarts: positiveInt(entry.pm2_env?.restart_time) ?? 0,
            workingDirectory: safePath(entry.pm2_env?.pm_cwd), ports: pid === null ? [] : [...(projectPorts.get(pid) ?? [])],
          });
        }
      } catch { warnings.push('PM2 is available but returned unreadable process data.'); }
    } else warnings.push('PM2 inventory is unavailable to the panel service account.');

    if (dockerResult.code === 0) {
      const stats = await runReadCommand('docker', ['stats', '--no-stream', '--format', '{{json .}}']);
      const statMap = new Map<string, { cpu: number | null; memory: number | null }>();
      if (stats.code === 0) for (const line of stats.stdout.split(/\r?\n/).filter(Boolean)) {
        try {
          const row = JSON.parse(line) as { ID?: string; CPUPerc?: string; MemUsage?: string };
          const id = safeText(row.ID, ''); if (id) statMap.set(id, { cpu: percent(row.CPUPerc), memory: memoryBytes(row.MemUsage) });
        } catch { /* Ignore malformed stats lines. */ }
      }
      for (const line of dockerResult.stdout.split(/\r?\n/).filter(Boolean).slice(0, 100)) {
        try {
          const row = JSON.parse(line) as DockerRow;
          const id = safeText(row.ID, ''); if (!/^[a-f0-9]{12,64}$/i.test(id)) continue;
          const usage = statMap.get(id) ?? statMap.get(id.slice(0, 12));
          const ports = [...(row.Ports ?? '').matchAll(/(?:^|,\s*)(?:[^:,]+:)?(\d+)->/g)].map((match) => Number(match[1])).filter(validPort);
          projects.push({ id: `docker:${id}`, kind: 'docker', name: safeText(row.Names, `Container ${id.slice(0, 12)}`), status: safeText(row.Status, 'unknown'), pid: null, cpuPercent: usage?.cpu ?? null, memoryBytes: usage?.memory ?? null, uptimeSeconds: null, restarts: null, workingDirectory: null, ports, image: safeText(row.Image, 'Unknown image') });
        } catch { warnings.push('A Docker inventory row could not be parsed.'); }
      }
    } else warnings.push('Docker inventory is unavailable to the panel service account.');

    if (unitsResult.code === 0) {
      const units = unitsResult.stdout.split(/\r?\n/).map((line) => line.trim().split(/\s+/)[0] ?? '').filter((unit) => /^(hbn-|project-)[a-zA-Z0-9_.@-]+\.service$/.test(unit) && !privateUnits.has(unit)).slice(0, 50);
      const unitDetails = await Promise.all(units.map(async (unit) => ({ unit, result: await runReadCommand('systemctl', ['show', '--no-pager', '--property=Id,Description,MainPID,ActiveState,SubState,ActiveEnterTimestamp', unit], 2_500) })));
      for (const { unit, result } of unitDetails) {
        if (result.code !== 0) continue;
        const values = parseProperties(result.stdout);
        const pid = positiveInt(values.MainPID);
        const process = pid === null ? undefined : processByPid.get(pid);
        projects.push({ id: `systemd:${unit}`, kind: 'systemd', name: safeText(values.Description, unit), status: `${values.ActiveState ?? 'unknown'}${values.SubState ? ` / ${values.SubState}` : ''}`, pid, cpuPercent: process ? finiteOrNull(process.cpu) : null, memoryBytes: process ? finiteOrNull(process.memRss) : null, uptimeSeconds: elapsedSeconds(Date.parse(values.ActiveEnterTimestamp ?? '')), restarts: null, workingDirectory: null, ports: pid === null ? [] : [...(projectPorts.get(pid) ?? [])] });
      }
    } else warnings.push('Project systemd units are unavailable to the panel service account.');

    return { projects: projects.sort((a, b) => a.name.localeCompare(b.name)).slice(0, 150), warnings: [...new Set(warnings)], sampledAt: Date.now() };
  }

  async ports(): Promise<{ ports: ListenerItem[]; sampledAt: number }> {
    if (process.platform !== 'linux') return { ports: [], sampledAt: Date.now() };
    const [connections, { projects }] = await Promise.all([si.networkConnections().catch(() => []), this.projects()]);
    const projectByPid = new Map(projects.filter((project) => project.pid !== null).map((project) => [project.pid!, project.name]));
    const listeners = new Map<string, ListenerItem>();
    const protectedPorts = new Set([config.SSH_PORT, 80, config.PANEL_HTTPS_PORT]);
    for (const connection of connections) {
      if (connection.state !== 'LISTEN') continue;
      const port = Number(connection.localPort); if (!validPort(port)) continue;
      const address = safeText(connection.localAddress, 'unknown');
      const exposure = classifyAddress(address);
      const protocol = safeText(connection.protocol, 'tcp').toLowerCase();
      const pid = positiveInt(connection.pid);
      const key = `${protocol}|${address}|${port}|${pid ?? ''}`;
      listeners.set(key, { id: createHash('sha256').update(key).digest('hex').slice(0, 20), protocol, address, port, pid, process: safeText(connection.process, 'unknown'), exposure, warning: exposure === 'public' && !protectedPorts.has(port), projectName: pid === null ? null : projectByPid.get(pid) ?? null });
    }
    return { ports: [...listeners.values()].sort((a, b) => a.port - b.port || a.address.localeCompare(b.address)), sampledAt: Date.now() };
  }

  async firewall(): Promise<{ available: boolean; status: 'active' | 'inactive' | 'unknown'; sshPort: number; panelHttpsPort: number; rules: FirewallRule[]; fail2ban: { available: boolean; jails: { name: string; bannedIps: string[] }[] }; message?: string; sampledAt: number }> {
    const [ufw, fail2ban] = await Promise.all([runReadCommand('ufw', ['status', 'numbered']), runReadCommand('fail2ban', ['status'])]);
    const active = ufw.code === 0 ? /^Status:\s*active/im.test(ufw.stdout) : false;
    const rules = ufw.code === 0 ? parseUfwRules(ufw.stdout) : [];
    let jails: { name: string; bannedIps: string[] }[] = [];
    if (fail2ban.code === 0) {
      const list = fail2ban.stdout.match(/Jail list:\s*(.*)/i)?.[1] ?? '';
      const names = list.split(',').map((name) => name.trim()).filter((name) => /^[A-Za-z0-9_.-]{1,64}$/.test(name)).slice(0, 30);
      jails = await Promise.all(names.map(async (name) => {
        const result = await runReadCommand('fail2ban', ['status', name]);
        const ips = result.code === 0 ? (result.stdout.match(/Banned IP list:\s*(.*)/i)?.[1] ?? '').split(/\s+/).filter((ip) => net.isIP(ip)) : [];
        return { name, bannedIps: ips.slice(0, 200) };
      }));
    }
    const available = ufw.code === 0;
    return { available, status: available ? active ? 'active' : 'inactive' : 'unknown', sshPort: config.SSH_PORT, panelHttpsPort: config.PANEL_HTTPS_PORT, rules, fail2ban: { available: fail2ban.code === 0, jails }, ...(available ? {} : { message: 'UFW status is not readable by the panel service account.' }), sampledAt: Date.now() };
  }

  async docker(): Promise<{ containers: ProjectItem[]; images: { id: string; repository: string; tag: string; size: string; dangling: boolean }[]; volumes: { name: string; driver: string }[]; composeProjects: { name: string; status: string; configFiles: string }[]; sampledAt: number }> {
    const [projects, imageResult, volumeResult, composeResult] = await Promise.all([
      this.projects(),
      runReadCommand('docker', ['image', 'ls', '--no-trunc', '--format', '{{.ID}}\t{{.Repository}}\t{{.Tag}}\t{{.Size}}']),
      runReadCommand('docker', ['volume', 'ls', '--format', '{{.Name}}\t{{.Driver}}']),
      runReadCommand('docker', ['compose', 'ls', '--all', '--format', 'json']),
    ]);
    const images = imageResult.code === 0 ? imageResult.stdout.split(/\r?\n/).map((line) => {
      const [id, repository, tag, ...size] = line.split('\t');
      if (!id || !/^sha256:[a-f0-9]{64}$/.test(id)) return null;
      return { id, repository: safeText(repository, 'unknown'), tag: safeText(tag, 'unknown'), size: safeText(size.join(' '), 'unknown'), dangling: repository === '<none>' || tag === '<none>' };
    }).filter((image): image is NonNullable<typeof image> => image !== null).slice(0, 150) : [];
    const volumes = volumeResult.code === 0 ? volumeResult.stdout.split(/\r?\n/).map((line) => {
      const [name, driver] = line.split('\t');
      return name && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(name) ? { name, driver: safeText(driver, 'unknown') } : null;
    }).filter((volume): volume is NonNullable<typeof volume> => volume !== null).slice(0, 150) : [];
    let composeProjects: { name: string; status: string; configFiles: string }[] = [];
    if (composeResult.code === 0) {
      try {
        const rows = JSON.parse(composeResult.stdout) as Record<string, unknown>[];
        composeProjects = rows.slice(0, 100).flatMap((row) => {
          const name = row.Name ?? row.name;
          if (typeof name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(name)) return [];
          return [{ name, status: safeText(row.Status ?? row.status, 'unknown'), configFiles: safeText(row.ConfigFiles ?? row.configFiles, 'Not reported') }];
        });
      } catch { composeProjects = []; }
    }
    return { containers: projects.projects.filter((project) => project.kind === 'docker'), images, volumes, composeProjects, sampledAt: Date.now() };
  }
}

export function parseUfwRules(output: string): FirewallRule[] {
  const lines = output.split(/\r?\n/);
  const result: FirewallRule[] = [];
  for (const line of lines) {
    const match = line.match(/^\[\s*(\d+)\]\s+(.+?)\s+(ALLOW|DENY|REJECT|LIMIT)(?:\s+IN)?\s+(.+)$/i);
    if (!match) continue;
    const id = Number(match[1]);
    const summary = match[2]!.trim();
    const normalized = `${summary} ${match[3]} ${match[4]}`.replace(/\s+/g, ' ').trim();
    const specMatch = summary.match(/^(\d{1,5})(?:(\s*:\s*\d{1,5}))?\/(tcp|udp)(?:\s+\(v6\))?$/i);
    const portSpec = specMatch?.[1];
    const startPort = Number(portSpec);
    const endPort = specMatch?.[2] ? Number(specMatch[2].replace(':', '').trim()) : startPort;
    const ports = Number.isInteger(startPort) && Number.isInteger(endPort) && startPort >= 1 && endPort <= 65535 && startPort <= endPort && endPort - startPort <= 1000
      ? Array.from({ length: endPort - startPort + 1 }, (_, index) => startPort + index) : [];
    const allow = match[3]!.toUpperCase() === 'ALLOW';
    const protectedPorts = new Set([config.SSH_PORT, config.PANEL_HTTPS_PORT]);
    result.push({ id, fingerprint: createHash('sha256').update(normalized.toLowerCase()).digest('hex'), summary: normalized, action: match[3]!.toUpperCase(), ports: [...new Set(ports)], protected: allow && ports.some((port) => protectedPorts.has(port)), port: specMatch && !specMatch[2] ? Number(specMatch[1]) : null, protocol: specMatch?.[3]?.toLowerCase() ?? '', deletable: Boolean(specMatch && !specMatch[2] && /^Anywhere(?:\s+\(v6\))?$/i.test(match[4]!.trim())) });
  }
  const counts = new Map<string, number>();
  for (const rule of result) if (rule.port !== null) {
    const key = `${rule.action}|${rule.port}|${rule.protocol}`; counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return result.map((rule) => ({ ...rule, deletable: rule.deletable && !rule.protected && rule.port !== null && counts.get(`${rule.action}|${rule.port}|${rule.protocol}`) === 1 }));
}

function classifyAddress(address: string): ListenerItem['exposure'] {
  if (['127.0.0.1', '::1', 'localhost'].includes(address)) return 'local';
  if (address === '0.0.0.0' || address === '::' || address === '*') return 'public';
  if (net.isIP(address) === 4) return isPrivateV4(address) ? 'private' : 'public';
  if (net.isIP(address) === 6) return address.toLowerCase().startsWith('fc') || address.toLowerCase().startsWith('fd') || address.toLowerCase().startsWith('fe80:') ? 'private' : 'public';
  return 'private';
}
function isPrivateV4(ip: string): boolean { const [a, b, c] = ip.split('.').map(Number); return a === 10 || a === 127 || a === 0 || a === 169 && b === 254 || a === 172 && b !== undefined && b >= 16 && b <= 31 || a === 192 && (b === 168 || b === 0 && c === 0 || b === 0 && c === 2) || a === 198 && (b === 18 || b === 19 || b === 51 && c === 100) || a === 203 && b === 0 && c === 113 || a !== undefined && a >= 224; }
function parseProperties(output: string): Record<string, string> { return Object.fromEntries(output.split(/\r?\n/).filter((line) => line.includes('=')).map((line) => { const index = line.indexOf('='); return [line.slice(0, index), line.slice(index + 1)]; })); }
function safeText(value: unknown, fallback: string): string { return typeof value === 'string' && value.length > 0 && value.length <= 256 ? value.replace(/[\0\r\n]/g, '').trim() || fallback : fallback; }
function safePath(value: unknown): string | null { return typeof value === 'string' && value.startsWith('/') && value.length <= 1024 && !value.includes('\0') ? value : null; }
function positiveInt(value: unknown): number | null { const number = typeof value === 'number' ? value : Number(value); return Number.isSafeInteger(number) && number > 0 ? number : null; }
function finiteOrNull(value: unknown): number | null { const number = Number(value); return Number.isFinite(number) && number >= 0 ? number : null; }
function validPort(value: unknown): value is number { return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 65535; }
function percent(value: unknown): number | null { if (typeof value !== 'string') return null; return finiteOrNull(value.replace('%', '')); }
function memoryBytes(value: unknown): number | null { if (typeof value !== 'string') return null; const amount = value.split('/')[0]?.trim().match(/^([\d.]+)\s*(B|KiB|MiB|GiB)?$/i); if (!amount) return null; const number = Number(amount[1]); const unit = (amount[2] ?? 'B').toLowerCase(); const multiplier = unit === 'kib' ? 1024 : unit === 'mib' ? 1024 ** 2 : unit === 'gib' ? 1024 ** 3 : 1; return Number.isFinite(number) ? number * multiplier : null; }
function elapsedSeconds(value: unknown): number | null { const time = typeof value === 'number' ? value : Date.parse(String(value ?? '')); return Number.isFinite(time) && time > 0 ? Math.max(0, Math.floor((Date.now() - time) / 1000)) : null; }
type Pm2Process = { pm_id?: number; name?: string; pid?: number; pm2_env?: { status?: string; pm_uptime?: number; restart_time?: number; pm_cwd?: string }; monit?: { cpu?: number; memory?: number } };
type DockerRow = { ID?: string; Image?: string; Names?: string; Status?: string; Ports?: string };
