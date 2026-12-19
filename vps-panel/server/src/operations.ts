import * as net from 'node:net';
import { z } from 'zod';
import { config } from './config.js';
import { runPrivilegedCommand, runReadCommand, type CommandResult } from './command-runner.js';
import { ActionError } from './errors.js';
import { InventoryService, type ProjectItem } from './inventory.js';

export type OperationAction = 'project.control' | 'project.delete' | 'firewall.rule.add' | 'firewall.rule.delete' | 'fail2ban.unban';
const projectControlSchema = z.object({ id: z.string().min(1).max(128), kind: z.enum(['pm2', 'systemd', 'docker']), operation: z.enum(['start', 'stop', 'restart', 'reload']) }).strict();
const projectDeleteSchema = z.object({ id: z.string().regex(/^pm2:\d+$/) }).strict();
const firewallAddSchema = z.object({ action: z.enum(['allow', 'deny']), port: z.number().int().min(1).max(65535), protocol: z.enum(['tcp', 'udp']), source: z.string().min(1).max(64).default('Anywhere'), comment: z.string().trim().min(1).max(48).regex(/^[A-Za-z0-9][A-Za-z0-9 _.-]*$/) }).strict();
const firewallDeleteSchema = z.object({ fingerprint: z.string().regex(/^[a-f0-9]{64}$/) }).strict();
const unbanSchema = z.object({ jail: z.string().regex(/^[A-Za-z0-9_.-]{1,64}$/), ip: z.string().refine((value) => net.isIP(value) !== 0) }).strict();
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
  const parsed = unbanSchema.safeParse(parameters); if (!parsed.success) throw new Error('Invalid fail2ban selection.');
  return { action, title: 'Unban address', target: `${parsed.data.ip} · ${parsed.data.jail}`, description: `Remove ${parsed.data.ip} from the selected fail2ban jail.`, destructive: false };
}

export class OperationsService {
  constructor(
    private readonly inventory = new InventoryService(),
    private readonly readCommand = runReadCommand,
    private readonly privilegedCommand = runPrivilegedCommand,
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
    return this.unban(unbanSchema.parse(parameters), password);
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
