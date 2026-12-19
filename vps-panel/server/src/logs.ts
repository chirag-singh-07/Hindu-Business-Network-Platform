import { z } from 'zod';
import { runReadCommand } from './command-runner.js';
import { ActionError } from './errors.js';
import { FileManagerService } from './file-manager.js';
import { InventoryService } from './inventory.js';

export type LogSource = { id: string; name: string; kind: 'pm2' | 'systemd' | 'docker' | 'nginx' | 'file'; project?: string };
const sourceIdSchema = z.string().min(1).max(2048);

export class LogService {
  private cachedSources: { sources: LogSource[]; sampledAt: number } | null = null;
  constructor(private readonly inventory = new InventoryService(), private readonly files = new FileManagerService()) {}

  async sources(): Promise<{ sources: LogSource[]; sampledAt: number }> {
    if (this.cachedSources && Date.now() - this.cachedSources.sampledAt < 15_000) return this.cachedSources;
    const [{ projects }, roots] = await Promise.all([this.inventory.projects(), this.files.listRoots()]);
    const sources: LogSource[] = [];
    for (const project of projects) {
      if (project.kind === 'pm2') sources.push({ id: project.id, name: `${project.name} · PM2`, kind: 'pm2', project: project.name });
      if (project.kind === 'docker') sources.push({ id: project.id, name: `${project.name} · Docker`, kind: 'docker', project: project.name });
      if (project.kind === 'systemd') sources.push({ id: project.id, name: `${project.name} · journal`, kind: 'systemd', project: project.name });
    }
    for (const root of roots.filter((item) => item.available)) {
      const pending = [{ path: '', depth: 0 }];
      let scanned = 0;
      while (pending.length && scanned < 500) {
        const current = pending.shift()!;
        let directory;
        try { directory = await this.files.listDirectory(root.id, current.path); } catch { continue; }
        for (const entry of directory.entries) {
          scanned++;
          if (entry.kind === 'directory' && current.depth < 3) pending.push({ path: entry.path, depth: current.depth + 1 });
          if (entry.kind !== 'file' || !isLogFile(entry.name, entry.path)) continue;
          const source: LogSource = { id: `file:${root.id}:${entry.path}`, name: `${root.name}/${entry.path}`, kind: isNginx(entry.path) ? 'nginx' : 'file' };
          if (!sources.some((existing) => existing.id === source.id)) sources.push(source);
        }
        if (sources.length >= 200) break;
      }
      if (sources.length >= 200) break;
    }
    this.cachedSources = { sources: sources.slice(0, 200), sampledAt: Date.now() };
    return this.cachedSources;
  }

  async tail(sourceId: string, requestedLines = 200, search = ''): Promise<{ source: LogSource; lines: string[]; sampledAt: number }> {
    const id = sourceIdSchema.parse(sourceId);
    const lines = Math.max(1, Math.min(1000, Math.floor(requestedLines)));
    const sources = await this.sources();
    const source = sources.sources.find((item) => item.id === id);
    if (!source) throw new ActionError('That log source is not available. Refresh the source list.', 404);
    let output: string[];
    if (source.kind === 'pm2') {
      const pmId = source.id.match(/^pm2:(\d+)$/)?.[1];
      if (!pmId) throw new ActionError('The PM2 log target is invalid.', 400);
      output = commandLines(await runReadCommand('pm2', ['logs', pmId, '--lines', String(lines), '--nostream', '--raw', '--no-color']));
    } else if (source.kind === 'docker') {
      const containerId = source.id.match(/^docker:([a-f0-9]{12,64})$/i)?.[1];
      if (!containerId) throw new ActionError('The Docker log target is invalid.', 400);
      output = commandLines(await runReadCommand('docker', ['logs', '--tail', String(lines), '--timestamps', containerId]));
    } else if (source.kind === 'systemd') {
      const unit = source.id.match(/^systemd:((?:hbn-|project-)[a-zA-Z0-9_.@-]+\.service)$/)?.[1];
      if (!unit) throw new ActionError('The journal target is invalid.', 400);
      output = commandLines(await runReadCommand('journalctl', ['--no-pager', '--lines', String(lines), '--output', 'short-iso', '--unit', unit]));
    } else {
      const parsed = source.id.match(/^file:(root-\d+):(.+)$/);
      if (!parsed) throw new ActionError('The file log target is invalid.', 400);
      output = await this.files.tailFile(parsed[1]!, parsed[2]!, lines);
    }
    const query = search.trim().toLocaleLowerCase().slice(0, 200);
    if (query) output = output.filter((line) => line.toLocaleLowerCase().includes(query));
    return { source, lines: output.slice(-lines), sampledAt: Date.now() };
  }
}

function commandLines(result: { code: number; stdout: string; stderr: string }): string[] {
  if (result.code !== 0) throw new ActionError('This log source could not be read by the panel account.', 503);
  return result.stdout.split(/\r?\n/).filter(Boolean).slice(-1000).map((line) => line.slice(0, 16_384));
}
function isLogFile(name: string, path: string): boolean { return /\.log(?:\.\d+)?$/i.test(name) || /(?:access|error)\.log(?:\.\d+)?$/i.test(path); }
function isNginx(path: string): boolean { return /(?:^|\/)nginx\/(?:access|error)\.log(?:\.\d+)?$/i.test(path); }
