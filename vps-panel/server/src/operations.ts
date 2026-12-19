import * as net from 'node:net';
import { z } from 'zod';
import { config } from './config.js';
import { runPrivilegedCommand, runReadCommand, type CommandResult } from './command-runner.js';
import { ActionError } from './errors.js';
import { InventoryService, type ProjectItem } from './inventory.js';
import { FileManagerService, type FileAction } from './file-manager.js';

export type OperationAction = 'project.control' | 'project.delete' | 'firewall.rule.add' | 'firewall.rule.delete' | 'fail2ban.unban' | 'storage.cleanup' | FileAction;
type CleanupKind = 'old-logs' | 'journald' | 'apt-cache' | 'pm2-logs' | 'docker-images' | 'docker-volumes' | 'tmp-files';
const projectControlSchema = z.object({ id: z.string().min(1).max(128), kind: z.enum(['pm2', 'systemd', 'docker']), operation: z.enum(['start', 'stop', 'restart', 'reload']) }).strict();
const projectDeleteSchema = z.object({ id: z.string().regex(/^pm2:\d+$/) }).strict();
const firewallAddSchema = z.object({ action: z.enum(['allow', 'deny']), port: z.number().int().min(1).max(65535), protocol: z.enum(['tcp', 'udp']), source: z.string().min(1).max(64).default('Anywhere'), comment: z.string().trim().min(1).max(48).regex(/^[A-Za-z0-9][A-Za-z0-9 _.-]*$/) }).strict();
const firewallDeleteSchema = z.object({ fingerprint: z.string().regex(/^[a-f0-9]{64}$/) }).strict();
const unbanSchema = z.object({ jail: z.string().regex(/^[A-Za-z0-9_.-]{1,64}$/), ip: z.string().refine((value) => net.isIP(value) !== 0) }).strict();
const fileSchemas: Record<FileAction, z.ZodType<Record<string, unknown>>> = {
  'file.upload': z.object({ rootId: z.string().regex(/^root-\d+$/), path: z.string().min(1).max(4096), contentBase64: z.string().max(4_200_000) }).strict(),
  'file.edit': z.object({ rootId: z.string().regex(/^root-\d+$/), path: z.string().min(1).max(4096), contentBase64: z.string().max(700_000) }).strict(),
  'file.rename': z.object({ rootId: z.string().regex(/^root-\d+$/), path: z.string().min(1).max(4096), newPath: z.string().min(1).max(4096) }).strict(),
  'file.delete': z.object({ rootId: z.string().regex(/^root-\d+$/), path: z.string().min(1).max(4096) }).strict(),
  'folder.create': z.object({ rootId: z.string().regex(/^root-\d+$/), path: z.string().min(1).max(4096) }).strict(),
  'folder.delete': z.object({ rootId: z.string().regex(/^root-\d+$/), path: z.string().min(1).max(4096) }).strict(),
};
const cleanupSchema = z.object({ kind: z.enum(['old-logs', 'journald', 'apt-cache', 'pm2-logs', 'docker-images', 'docker-volumes', 'tmp-files']), targets: z.array(z.string().min(1).max(128)).min(1).max(250) }).strict().refine((value) => new Set(value.targets).size === value.targets.length);
const actionWords = { start: 'Start', stop: 'Stop', restart: 'Restart', reload: 'Reload' };

export function describeOperation(action: OperationAction, parameters: Record<string, unknown>) {
  if (action === 'project.control') {
    const parsed = projectControlSchema.safeParse(parameters); if (!parsed.success) throw new Error('Invalid project operation.');
    return { action, title: `${actionWords[parsed.data.operation]} project`, target: parsed.data.id, description: `Run the ${parsed.data.operation} operation for this detected ${parsed.data.kind} project. No project files will be removed.`, destructive: false };
  }
  if (action === 'project.delete') {
    const parsed = projectDeleteSchema.safeParse(parameters); if (!parsed.success) throw new Error('Invalid PM2 deletion request.');
    return { action, title: 'Remove PM2 process entry', target: parsed.data.id, description: 'Run the fixed PM2 delete action for this process. This removes its PM2 process definition but does not delete project files.', destructive: true };
  }
  if (action === 'firewall.rule.add') {
    const parsed = firewallAddSchema.safeParse(parameters); if (!parsed.success || !validSource(parsed.data.source)) throw new Error('Invalid firewall rule.');
    return { action, title: `${parsed.data.action === 'allow' ? 'Allow' : 'Block'} inbound port`, target: `${parsed.data.port}/${parsed.data.protocol} from ${parsed.data.source}`, description: `Add a UFW ${parsed.data.action} rule for ${parsed.data.protocol.toUpperCase()} port ${parsed.data.port}${parsed.data.source === 'Anywhere' ? ' from any source' : ` from ${parsed.data.source}`}. SSH and panel HTTPS ports are protected from blocking rules.`, destructive: true };
  }
  if (action === 'firewall.rule.delete') {
    const parsed = firewallDeleteSchema.safeParse(parameters); if (!parsed.success) throw new Error('Invalid firewall rule selection.');
    return { action, title: 'Remove firewall rule', target: parsed.data.fingerprint.slice(0, 12), description: 'Remove the selected exact port/protocol UFW rule. Rules protecting SSH and panel HTTPS cannot be removed.', destructive: true };
  }
  if (action.startsWith('file.') || action.startsWith('folder.')) {
    const fileAction = action as FileAction;
    const parsed = fileSchemas[fileAction]?.safeParse(parameters);
    if (!parsed?.success) throw new Error('Invalid file operation.');
    const params = parsed.data;
    const target = `${String(params.rootId)}:${String(params.path)}`;
    const deleting = fileAction === 'file.delete' || fileAction === 'folder.delete';
    return { action: fileAction, title: ({ 'file.upload': 'Upload file', 'file.edit': 'Save file changes', 'file.rename': 'Rename file or folder', 'file.delete': 'Delete file', 'folder.create': 'Create folder', 'folder.delete': 'Delete empty folder' } as Record<FileAction, string>)[fileAction], target, description: deleting ? 'Permanently remove this item inside the selected allowed root. Deleting a folder is limited to empty folders.' : 'Apply this file change inside the selected allowed root.', destructive: deleting };
  }
  if (action === 'storage.cleanup') {
    const parsed = cleanupSchema.safeParse(parameters); if (!parsed.success) throw new Error('Invalid cleanup selection.');
    return { action, title: 'Run storage cleanup', target: `${parsed.data.kind} · ${parsed.data.targets.length} preview target(s)`, description: cleanupDescription(parsed.data.kind), destructive: true };
  }
  const parsed = unbanSchema.safeParse(parameters); if (!parsed.success) throw new Error('Invalid fail2ban selection.');
  return { action, title: 'Unban address', target: `${parsed.data.ip} · ${parsed.data.jail}`, description: `Remove ${parsed.data.ip} from the selected fail2ban jail.`, destructive: false };
}

export class OperationsService {
  constructor(
    private readonly inventory = new InventoryService(),
    private readonly readCommand = runReadCommand,
    private readonly privilegedCommand = runPrivilegedCommand,
    private readonly files = new FileManagerService(),
  ) {}

  async execute(action: OperationAction, parameters: Record<string, unknown>, password: string): Promise<{ message: string; target: string }> {
    if (action === 'project.control') return this.controlProject(projectControlSchema.parse(parameters), password);
    if (action === 'project.delete') {
      const { id } = projectDeleteSchema.parse(parameters);
      const project = await this.findProject(id);
      if (project.kind !== 'pm2') throw new ActionError('Only a PM2 process entry can be removed in this phase.', 400);
      const result = await this.readCommand('pm2', ['delete', String(Number(id.slice(4)))]);
      assertCommand(result, 'PM2 could not remove that process entry.');
      return { message: 'PM2 process entry removed. Project files were not changed.', target: project.name };
    }
    if (action === 'firewall.rule.add') return this.addFirewallRule(firewallAddSchema.parse(parameters), password);
    if (action === 'firewall.rule.delete') return this.deleteFirewallRule(firewallDeleteSchema.parse(parameters), password);
    if (action.startsWith('file.') || action.startsWith('folder.')) {
      const fileAction = action as FileAction;
      const parsed = fileSchemas[fileAction]?.safeParse(parameters);
      if (!parsed?.success) throw new ActionError('The approved file operation is invalid.', 400);
      return this.files.write(fileAction, parsed.data);
    }
    if (action === 'storage.cleanup') return this.cleanup(cleanupSchema.parse(parameters), password);
    return this.unban(unbanSchema.parse(parameters), password);
  }

  async cleanupOptions() {
    const oldLogs = await this.files.oldLogFiles(30);
    const cards: { kind: CleanupKind; title: string; available: boolean; count: number; bytes: number | null; targets: string[]; note: string }[] = [
      { kind: 'old-logs', title: 'Old log files', available: true, count: oldLogs.length, bytes: oldLogs.reduce((sum, item) => sum + item.size, 0), targets: oldLogs.map((item) => item.id), note: 'Log files older than 30 days under configured roots. Only listed files can be removed.' },
    ];
    const [journal, apt, pm2, images, volumes, tmp] = await Promise.all([
      this.readCommand('journalctl', ['--disk-usage']),
      this.readCommand('du', ['-sb', '/var/cache/apt/archives']),
      this.readCommand('pm2', ['jlist']),
      this.readCommand('docker', ['image', 'ls', '--filter', 'dangling=true', '--no-trunc', '--format', '{{.ID}} {{.Size}}']),
      this.readCommand('docker', ['volume', 'ls', '--filter', 'dangling=true', '--format', '{{.Name}}']),
      this.readCommand('find', ['/tmp', '-xdev', '-mindepth', '1', '-maxdepth', '1', '-type', 'f', '-mtime', '+7', '-printf', '%s\\t%p\\n']),
    ]);
    const journalBytes = parseHumanBytes(journal.stdout);
    const aptBytes = parseDuBytes(apt.stdout);
    let pm2Count = 0;
    try { pm2Count = JSON.parse(pm2.stdout).length; } catch { /* PM2 unavailable. */ }
    const imageLines = images.code === 0 ? images.stdout.split(/\r?\n/).filter((line) => /^sha256:[a-f0-9]{64}\s+/.test(line)) : [];
    const imageTargets = imageLines.map((line) => line.split(/\s+/, 1)[0]!).slice(0, 250);
    const volumeTargets = volumes.code === 0 ? volumes.stdout.split(/\r?\n/).filter((name) => /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(name)).slice(0, 250) : [];
    const tmpCandidates = tmp.code === 0 ? tmp.stdout.split(/\r?\n/).map((line) => line.match(/^(\d+)\t(\/tmp\/[A-Za-z0-9_.-][^\r\n]*)$/)).filter((match): match is RegExpMatchArray => Boolean(match && match[2]!.length <= 128)) : [];
    cards.push(
      { kind: 'journald', title: 'Journal history', available: journal.code === 0, count: journal.code === 0 ? 1 : 0, bytes: journalBytes, targets: ['all'], note: 'Vacuum journal data older than 30 days.' },
      { kind: 'apt-cache', title: 'APT package cache', available: apt.code === 0, count: apt.code === 0 ? 1 : 0, bytes: aptBytes, targets: ['all'], note: 'Remove downloaded package archives. Installed packages are not changed.' },
      { kind: 'pm2-logs', title: 'PM2 logs', available: pm2.code === 0, count: pm2Count, bytes: null, targets: ['all'], note: 'Flush PM2-managed log files for the current PM2 user.' },
      { kind: 'docker-images', title: 'Dangling Docker images', available: images.code === 0, count: imageTargets.length, bytes: null, targets: imageTargets, note: 'Remove only dangling images not referenced by containers.' },
      { kind: 'docker-volumes', title: 'Unused Docker volumes', available: volumes.code === 0, count: volumeTargets.length, bytes: null, targets: volumeTargets, note: 'Permanently delete dangling volumes and their data.' },
      { kind: 'tmp-files', title: 'Old temporary files', available: tmp.code === 0, count: Math.min(tmpCandidates.length, 250), bytes: tmpCandidates.slice(0, 250).reduce((sum, item) => sum + Number(item[1]), 0), targets: tmpCandidates.slice(0, 250).map((item) => item[2]!), note: 'Delete regular files directly inside /tmp older than 7 days. Nested folders are left untouched.' },
    );
    return { cards, candidates: oldLogs.map(({ id, path, size, modifiedAt }) => ({ id, path, size, modifiedAt })), sampledAt: Date.now() };
  }

  private async cleanup(input: z.infer<typeof cleanupSchema>, password: string) {
    if (input.kind === 'old-logs') {
      const preview = await this.files.oldLogFiles(30);
      const selected = input.targets.map((id) => {
        const item = preview.find((candidate) => candidate.id === id);
        if (!item) throw new ActionError('A log cleanup target changed. Refresh the preview before continuing.', 409);
        return { rootId: item.rootId, path: item.path, id: item.id };
      });
      return this.files.removeOldLogs(selected, 30);
    }
    const options = await this.cleanupOptions();
    const card = options.cards.find((item) => item.kind === input.kind);
    if (!card?.available || !sameTargets(input.targets, card.targets)) throw new ActionError('The cleanup preview changed or the tool is unavailable. Refresh it before continuing.', 409);
    if (input.kind === 'journald') return this.runCleanupCommand(password, 'journalctl', ['--vacuum-time=30d'], 'Journal history vacuumed.' );
    if (input.kind === 'apt-cache') return this.runCleanupCommand(password, 'apt-get', ['clean'], 'APT package archives cleaned.');
    if (input.kind === 'pm2-logs') {
      const result = await this.readCommand('pm2', ['flush']); assertCommand(result, 'PM2 could not flush its log files.');
      return { message: 'PM2 log files flushed.', target: 'Current PM2 user' };
    }
    if (input.kind === 'docker-images') {
      for (const id of input.targets) {
        if (!/^sha256:[a-f0-9]{64}$/.test(id)) throw new ActionError('A Docker image target is invalid.', 400);
        const result = await this.privilegedCommand(password, 'docker', ['image', 'rm', '--', id]); assertCommand(result, 'Docker could not remove a selected dangling image.');
      }
      return { message: `Removed ${input.targets.length} dangling Docker image(s).`, target: 'Selected image IDs' };
    }
    if (input.kind === 'docker-volumes') {
      for (const name of input.targets) {
        if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(name)) throw new ActionError('A Docker volume target is invalid.', 400);
        const result = await this.privilegedCommand(password, 'docker', ['volume', 'rm', '--', name]); assertCommand(result, 'Docker could not remove a selected dangling volume.');
      }
      return { message: `Removed ${input.targets.length} dangling Docker volume(s).`, target: 'Selected volume names' };
    }
    let removed = 0;
    for (const path of input.targets) {
      if (!/^\/tmp\/[A-Za-z0-9_.-][^\r\n]*$/.test(path)) throw new ActionError('A temporary-file target is invalid.', 400);
      const escapedPath = path.replaceAll('\\', '\\\\').replaceAll('*', '\\*').replaceAll('?', '\\?').replaceAll('[', '\\[').replaceAll(']', '\\]');
      const result = await this.privilegedCommand(password, 'find', ['/tmp', '-xdev', '-mindepth', '1', '-maxdepth', '1', '-type', 'f', '-mtime', '+7', '-path', escapedPath, '-delete']);
      assertCommand(result, 'Temporary files could not be cleaned.');
      removed++;
    }
    return { message: `${removed} old regular file(s) directly under /tmp were removed.`, target: 'Selected preview paths' };
  }

  private async runCleanupCommand(password: string, command: 'journalctl' | 'apt-get', args: string[], message: string) {
    const result = await this.privilegedCommand(password, command, args); assertCommand(result, message);
    return { message, target: args.join(' ') };
  }

  private async controlProject(input: z.infer<typeof projectControlSchema>, password: string) {
    const project = await this.findProject(input.id);
    if (project.kind !== input.kind) throw new ActionError('The selected project changed. Refresh the project list.', 409);
    if (input.operation === 'reload' && project.kind === 'docker') throw new ActionError('Reload is not available for Docker containers.', 400);
    let result: CommandResult;
    if (project.kind === 'pm2') {
      const pm2Id = input.id.match(/^pm2:(\d+)$/)?.[1];
      if (!pm2Id) throw new ActionError('Invalid PM2 process ID.', 400);
      result = await this.readCommand('pm2', [input.operation, pm2Id]);
    } else if (project.kind === 'docker') {
      const dockerId = input.id.match(/^docker:([a-f0-9]{12,64})$/i)?.[1];
      if (!dockerId) throw new ActionError('Invalid Docker container ID.', 400);
      result = await this.privilegedCommand(password, 'docker', [input.operation, dockerId]);
    } else {
      const unit = input.id.match(/^systemd:((?:hbn-|project-)[a-zA-Z0-9_.@-]+\.service)$/)?.[1];
      if (!unit || !isProjectSystemdUnit(unit)) throw new ActionError('This systemd unit is outside the project allowlist.', 403);
      result = await this.privilegedCommand(password, 'systemctl', [input.operation, unit]);
    }
    assertCommand(result, `Could not ${input.operation} this project.`);
    return { message: `Project ${input.operation} request completed.`, target: project.name };
  }

  private async addFirewallRule(input: z.infer<typeof firewallAddSchema>, password: string) {
    if (!validSource(input.source)) throw new ActionError('Enter a valid source address or CIDR.', 400);
    const protectedPorts = new Set([config.SSH_PORT, config.PANEL_HTTPS_PORT]);
    if (input.action === 'deny' && protectedPorts.has(input.port)) throw new ActionError('A blocking rule cannot target the configured SSH or panel HTTPS port.', 403);
    const spec = `${input.port}/${input.protocol}`;
    const args = input.source === 'Anywhere'
      ? [input.action, spec, 'comment', input.comment]
      : [input.action, 'from', input.source, 'to', 'any', 'port', String(input.port), 'proto', input.protocol, 'comment', input.comment];
    const result = await this.privilegedCommand(password, 'ufw', args);
    assertCommand(result, 'UFW could not add this rule. Check firewall status and rule compatibility.');
    return { message: `UFW ${input.action} rule added.`, target: spec };
  }

  private async deleteFirewallRule(input: z.infer<typeof firewallDeleteSchema>, password: string) {
    const firewall = await this.inventory.firewall();
    if (!firewall.available) throw new ActionError('UFW rules are not readable by the panel service account.', 503);
    const rule = firewall.rules.find((candidate) => candidate.fingerprint === input.fingerprint);
    if (!rule) throw new ActionError('The firewall rule changed. Refresh the list and try again.', 409);
    if (rule.protected) throw new ActionError('The configured SSH and panel HTTPS rules are protected.', 403);
    if (!rule.deletable || rule.port === null || !['tcp', 'udp'].includes(rule.protocol)) throw new ActionError('Only exact port rules from Anywhere can be removed in this phase.', 400);
    const result = await this.privilegedCommand(password, 'ufw', ['--force', 'delete', rule.action.toLowerCase(), `${rule.port}/${rule.protocol}`]);
    assertCommand(result, 'UFW could not remove this rule. Refresh the firewall list and try again.');
    return { message: 'UFW rule removed.', target: rule.summary };
  }

  private async unban(input: z.infer<typeof unbanSchema>, password: string) {
    const firewall = await this.inventory.firewall();
    const jail = firewall.fail2ban.jails.find((candidate) => candidate.name === input.jail && candidate.bannedIps.includes(input.ip));
    if (!jail) throw new ActionError('That address is no longer listed in the selected fail2ban jail.', 409);
    const result = await this.privilegedCommand(password, 'fail2ban', ['set', input.jail, 'unbanip', input.ip]);
    assertCommand(result, 'Fail2ban could not remove this ban.');
    return { message: 'Address unbanned.', target: `${input.ip} · ${input.jail}` };
  }

  private async findProject(id: string): Promise<ProjectItem> {
    const { projects } = await this.inventory.projects();
    const project = projects.find((item) => item.id === id);
    if (!project) throw new ActionError('The project is no longer available. Refresh the project list.', 409);
    return project;
  }
}

function assertCommand(result: CommandResult, message: string): void {
  if (result.code !== 0) throw new ActionError(message, 400);
}
function cleanupDescription(kind: CleanupKind): string {
  return ({
    'old-logs': 'Delete only the selected .log files older than 30 days under configured allowed roots.',
    journald: 'Ask systemd-journald to remove archived journal data older than 30 days.',
    'apt-cache': 'Clear downloaded APT package archives. Installed packages are not changed.',
    'pm2-logs': 'Flush the PM2 log files for the current PM2 user.',
    'docker-images': 'Permanently remove only the selected dangling Docker images.',
    'docker-volumes': 'Permanently remove selected dangling Docker volumes and their stored data.',
    'tmp-files': 'Delete regular files directly under /tmp that are older than 7 days. Nested folders are left untouched.',
  } as Record<CleanupKind, string>)[kind];
}
function sameTargets(selected: string[], fresh: string[]): boolean { return selected.length === fresh.length && [...selected].sort().every((value, index) => value === [...fresh].sort()[index]); }
function parseDuBytes(output: string): number | null { const value = output.match(/^(\d+)\s+/)?.[1]; return value ? Number(value) : null; }
function parseHumanBytes(output: string): number | null {
  const found = output.match(/([\d.]+)\s*(B|K|M|G|T|KiB|MiB|GiB|TiB)(?:i?B)?\b/i);
  if (!found) return null;
  const unit = found[2]!.toLowerCase();
  const index = unit.startsWith('t') ? 4 : unit.startsWith('g') ? 3 : unit.startsWith('m') ? 2 : unit.startsWith('k') ? 1 : 0;
  const base = /i/.test(unit) ? 1024 : 1000;
  return Number(found[1]) * base ** index;
}
function isProjectSystemdUnit(unit: string): boolean { return /^(hbn-|project-)[a-zA-Z0-9_.@-]+\.service$/.test(unit) && !['hbn-panel.service', 'hbn-vps-panel.service', 'project-vps-panel.service'].includes(unit) && !['ssh.service', 'sshd.service', 'nginx.service', 'docker.service'].includes(unit); }
function validSource(source: string): boolean {
  if (source === 'Anywhere') return true;
  const [address, bits] = source.split('/');
  const family = net.isIP(address ?? '');
  if (!family) return false;
  if (bits === undefined) return true;
  const prefix = Number(bits);
  return Number.isInteger(prefix) && prefix >= 0 && prefix <= (family === 4 ? 32 : 128);
}
