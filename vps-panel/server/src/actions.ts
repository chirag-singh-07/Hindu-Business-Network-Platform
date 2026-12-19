import { createHash } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { audit, db } from './database.js';
import { config } from './config.js';
import {
  clearActionFailures,
  consumeActionNonce,
  createActionNonce,
  decryptTotpSecret,
  isActionLocked,
  recordActionFailure,
  verifyTotp,
} from './security.js';
import { verifyVpsPassword } from './sudo.js';
import { sendActionLockoutAlert } from './alerts.js';
import type { MetricsService } from './metrics.js';
import { ActionError } from './errors.js';
import { describeOperation, OperationsService, type OperationAction } from './operations.js';

export { ActionError } from './errors.js';

export const approvalSchema = z.object({
  nonce: z.string().min(32).max(100),
  action: z.string().min(1).max(80),
  parameters: z.record(z.string(), z.unknown()).default({}),
  vpsPassword: z.string().min(1).max(256),
  totpCode: z.string().max(32).optional(),
}).strict();

const actionRegistry = {
  'metrics.refresh': {
    title: 'Refresh server metrics',
    target: 'This VPS',
    description: 'Collect a fresh read-only CPU, memory, disk, network, and host snapshot. No files or server settings will change.',
    destructive: false,
  },
  'account.setup': {
    title: 'Complete administrator security setup',
    target: 'Initial panel administrator',
    description: 'Enable mandatory TOTP and activate the first administrator account.',
    destructive: true,
  },
} as const;

type ActionName = keyof typeof actionRegistry | OperationAction;
type SessionForAction = { userId: string; ip?: string };
type VerifyResult = { action: ActionName; result?: unknown };

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([left], [right]) => left.localeCompare(right));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function hashParameters(parameters: Record<string, unknown>): string {
  return createHash('sha256').update(stableJson(parameters)).digest('hex');
}

export class ActionService {
  constructor(
    private readonly metrics: MetricsService,
    private readonly verifyPassword: (password: string) => Promise<boolean> = verifyVpsPassword,
    private readonly operations = new OperationsService(),
  ) {}

  describe(action: string, parameters: Record<string, unknown>) {
    if (!Object.hasOwn(actionRegistry, action)) {
      if (['project.control', 'project.delete', 'firewall.rule.add', 'firewall.rule.delete', 'fail2ban.unban', 'file.upload', 'file.edit', 'file.rename', 'file.delete', 'folder.create', 'folder.delete', 'storage.cleanup', 'terminal.open', 'terminal.toggle', 'cron.save', 'apt.update', 'apt.upgrade', 'nginx.site.add', 'nginx.config.test', 'nginx.reload', 'nginx.ssl.issue', 'backup.create', 'backup.restore', 'backup.schedule'].includes(action)) return describeOperation(action as OperationAction, parameters);
      throw new Error('Unknown action');
    }
    const name = action as keyof typeof actionRegistry;
    if (name === 'metrics.refresh' && Object.keys(parameters).length !== 0) throw new Error('This action does not accept parameters');
    if (name === 'account.setup' && (Object.keys(parameters).length !== 1 || typeof parameters.userId !== 'string')) throw new Error('This setup approval is invalid');
    return { action: name, ...actionRegistry[name] };
  }

  challenge(userId: string, action: string, parameters: Record<string, unknown>): { nonce: string; expiresAt: number; action: ReturnType<ActionService['describe']> } {
    const description = this.describe(action, parameters);
    const expiresAt = Date.now() + config.actionNonceSeconds * 1000;
    const nonce = createActionNonce(userId, action, hashParameters(parameters));
    return { nonce, expiresAt, action: description };
  }

  async authorize(approval: z.infer<typeof approvalSchema>, session: SessionForAction & { userId: string }, executeAction = false): Promise<VerifyResult> {
    try { return await this.authorizeInternal(approval, session, executeAction); }
    finally { approval.vpsPassword = ''; }
  }

  private async authorizeInternal(approval: z.infer<typeof approvalSchema>, session: SessionForAction, executeAction: boolean): Promise<VerifyResult> {
    if (isActionLocked(session.userId)) {
      audit({ actorId: session.userId, action: 'action.stepup', target: approval.action, ip: session.ip, outcome: 'failure', reason: 'locked_out' });
      throw new ActionError('Action authentication is temporarily locked. Try again in 15 minutes.', 423);
    }

    let description: ReturnType<ActionService['describe']>;
    try { description = this.describe(approval.action, approval.parameters); }
    catch { throw new ActionError('The approved action is invalid or has changed.', 400); }

    if (!consumeActionNonce({
      nonce: approval.nonce,
      userId: session.userId,
      action: approval.action,
      parametersHash: hashParameters(approval.parameters),
    })) {
      audit({ actorId: session.userId, action: 'action.stepup', target: approval.action, ip: session.ip, outcome: 'failure', reason: 'invalid_or_replayed_nonce' });
      throw new ActionError('This approval expired or was already used. Request a new approval.', 409);
    }

    // Validate TOTP before spending the one-request OS password check.
    if (description.destructive) {
      const status = approval.action === 'account.setup' ? 'enrolling' : 'active';
      const user = db.prepare('SELECT totp_secret_enc FROM admin_users WHERE id = ? AND status = ?').get(session.userId, status) as { totp_secret_enc: string } | undefined;
      let valid = false;
      try { valid = Boolean(user && approval.totpCode && verifyTotp(decryptTotpSecret(user.totp_secret_enc), approval.totpCode)); } catch { valid = false; }
      if (!valid) {
        const lock = recordActionFailure(session.userId);
        if (lock.locked) void sendActionLockoutAlert();
        audit({ actorId: session.userId, action: 'action.stepup', target: description.action, ip: session.ip, outcome: 'failure', reason: lock.locked ? 'totp_lockout' : 'invalid_totp' });
        throw new ActionError(lock.locked ? 'Too many incorrect approvals. Action access is locked for 15 minutes.' : 'Enter a valid authenticator code and request a new approval.', lock.locked ? 423 : 401);
      }
    }

    let passwordValid = false;
    let result: unknown;
    try {
      passwordValid = await this.verifyPassword(approval.vpsPassword);
      if (passwordValid && executeAction) result = await this.execute(description.action, approval.parameters, approval.vpsPassword, session.userId);
    } catch (error) {
      audit({ actorId: session.userId, action: description.action, target: description.target, ip: session.ip, outcome: 'failure', reason: 'execution_failed' });
      if (error instanceof ActionError) throw error;
      throw new ActionError('The approved operation could not be completed.', 500);
    } finally { approval.vpsPassword = ''; }
    if (!passwordValid) {
      const lock = recordActionFailure(session.userId);
      if (lock.locked) void sendActionLockoutAlert();
      audit({ actorId: session.userId, action: 'action.stepup', target: description.action, ip: session.ip, outcome: 'failure', reason: lock.locked ? 'password_lockout' : 'invalid_os_password' });
      throw new ActionError(lock.locked ? 'Too many incorrect passwords. Action access is locked for 15 minutes.' : 'The VPS password was not accepted. Request a new approval and try again.', lock.locked ? 423 : 401);
    }

    clearActionFailures(session.userId);
    if (executeAction) audit({ actorId: session.userId, action: description.action, target: description.target, ip: session.ip, outcome: 'success' });
    return { action: description.action, ...(executeAction ? { result } : {}) };
  }

  async execute(action: ActionName, parameters: Record<string, unknown>, password: string, userId = ''): Promise<unknown> {
    if (action === 'metrics.refresh') {
      const sample = await this.metrics.collectNow();
      return { message: 'Metrics snapshot refreshed.', sampledAt: sample.sampledAt };
    }
    if (action === 'account.setup') throw new ActionError('Setup is completed by its dedicated endpoint.', 400);
    return this.operations.execute(action, parameters, password, userId);
  }
}

export function getApproval(request: FastifyRequest): z.infer<typeof approvalSchema> {
  const body = request.body as { approval?: unknown } | undefined;
  const result = approvalSchema.safeParse(body?.approval);
  if (!result.success) throw new ActionError('A valid action approval is required.', 400);
  return result.data;
}
