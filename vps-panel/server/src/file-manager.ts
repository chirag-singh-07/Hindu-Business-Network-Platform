import { createHash, randomUUID } from 'node:crypto';
import { open, lstat, mkdir, opendir, readFile, realpath, rename, rmdir, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { config } from './config.js';
import { ActionError } from './errors.js';

const maxTextBytes = 512 * 1024;
const maxUploadBytes = 3 * 1024 * 1024;
const maxDownloadBytes = 10 * 1024 * 1024;
const maxTailBytes = 1024 * 1024;
const blockedRoots = ['/etc', '/boot', '/bin', '/sbin', '/usr', '/var/lib', '/proc', '/sys', '/dev', '/root'];
type Root = { id: string; path: string; name: string };

export type FileAction = 'file.upload' | 'file.edit' | 'file.rename' | 'file.delete' | 'folder.create' | 'folder.delete';

export class FileManagerService {
  private readonly roots: Root[];

  constructor(roots = config.fileRoots) {
    this.roots = roots.map((value, index) => {
      const path = resolve(value);
      if (!isAbsolute(path) || path === resolve('/') || blockedRoots.some((blocked) => within(path, resolve(blocked)) || within(resolve(blocked), path))) {
        throw new Error(`PANEL_FILE_ROOTS contains a prohibited root: ${value}`);
      }
      return { id: `root-${index}`, path, name: basename(path) || path };
    });
    if (!this.roots.length) throw new Error('Configure at least one PANEL_FILE_ROOTS path.');
  }

  async listRoots() {
    return Promise.all(this.roots.map(async (root) => {
      try {
        const safeRoot = await this.canonicalRoot(root);
        const info = await lstat(safeRoot);
        return { id: root.id, name: root.name, path: safeRoot, available: info.isDirectory() };
      } catch { return { id: root.id, name: root.name, path: root.path, available: false }; }
    }));
  }

  async listDirectory(rootId: string, directory = '') {
    const { target } = await this.target(rootId, directory);
    const info = await lstat(target).catch(() => null);
    if (!info?.isDirectory()) throw new ActionError('Choose an available folder inside an allowed root.', 404);
    const directoryHandle = await opendir(target);
    const items = [];
    for await (const entry of directoryHandle) { items.push(entry); if (items.length >= 301) break; }
    const truncated = items.length > 300;
    const results = await Promise.all(items.slice(0, 300).map(async (entry) => {
      if (entry.isSymbolicLink()) return null;
      const path = directory ? `${directory}/${entry.name}` : entry.name;
      try {
        const absolute = await this.target(rootId, path);
        const stat = await lstat(absolute.target);
        if (!stat.isFile() && !stat.isDirectory()) return null;
        return { name: entry.name, path, kind: stat.isDirectory() ? 'directory' as const : 'file' as const, size: stat.isFile() ? stat.size : null, modifiedAt: stat.mtimeMs, extension: stat.isFile() ? extname(entry.name).toLowerCase() : '' };
      } catch { return null; }
    }));
    return { rootId, path: directory, entries: results.filter((entry): entry is NonNullable<typeof entry> => entry !== null).sort((a, b) => Number(b.kind === 'directory') - Number(a.kind === 'directory') || a.name.localeCompare(b.name)).slice(0, 300), truncated };
  }

  async readText(rootId: string, path: string) {
    const { target } = await this.target(rootId, path);
    const stat = await lstat(target).catch(() => null);
    if (!stat?.isFile() || stat.size > maxTextBytes) throw new ActionError('Only files up to 512 KB can be opened in the text editor.', 413);
    const buffer = await readFile(target);
    if (buffer.includes(0)) throw new ActionError('This file is binary and cannot be opened in the text editor.', 415);
    try { return { path, content: new TextDecoder('utf-8', { fatal: true }).decode(buffer), size: stat.size }; }
    catch { throw new ActionError('This file is not valid UTF-8 text.', 415); }
  }

  async resolvePath(rootId: string, path: string): Promise<{ absolute: string; root: string; relativePath: string }> {
    const { target, root: canonicalRoot } = await this.target(rootId, path);
    const info = await lstat(target).catch(() => null);
    if (!info?.isFile() && !info?.isDirectory()) throw new ActionError('Choose an existing file or folder inside an allowed root.', 404);
    return { absolute: target, root: canonicalRoot, relativePath: relative(canonicalRoot, target).split(sep).join('/') };
  }

  async download(rootId: string, path: string): Promise<{ name: string; content: Buffer }> {
    const { target } = await this.target(rootId, path);
    const stat = await lstat(target).catch(() => null);
    if (!stat?.isFile() || stat.size > maxDownloadBytes) throw new ActionError('Only files up to 10 MB can be downloaded from the panel.', 413);
    return { name: basename(target), content: await readFile(target) };
  }

  async usage() {
    const largest: { rootId: string; path: string; size: number }[] = [];
    const roots: { id: string; name: string; bytes: number; files: number; folders: number; truncated: boolean }[] = [];
    let budget = 5000;
    for (const root of this.roots) {
      let bytes = 0; let files = 0; let folders = 0; let truncated = false;
      let canonicalRoot = '';
      const visit = async (path: string, depth: number): Promise<void> => {
        if (budget <= 0) { truncated = true; return; }
        let directory;
        try { directory = await opendir(path); } catch { return; }
        for await (const entry of directory) {
          if (--budget < 0) { truncated = true; return; }
          if (entry.isSymbolicLink()) continue;
          const absolute = resolve(path, entry.name);
          try {
            const stat = await lstat(absolute);
            if (stat.isFile()) {
              bytes += stat.size; files++;
              largest.push({ rootId: root.id, path: relative(canonicalRoot, absolute).split(sep).join('/'), size: stat.size });
            } else if (stat.isDirectory()) {
              folders++;
              if (depth < 3) await visit(absolute, depth + 1);
            }
          } catch { /* Ignore entries that disappear while scanning. */ }
        }
      };
      try { canonicalRoot = await this.canonicalRoot(root); await visit(canonicalRoot, 0); } catch { truncated = true; }
      roots.push({ id: root.id, name: root.name, bytes, files, folders, truncated });
    }
    largest.sort((a, b) => b.size - a.size);
    return { roots, largestFiles: largest.slice(0, 25), sampledAt: Date.now() };
  }

  async oldLogFiles(days = 30) {
    const cutoff = Date.now() - days * 86_400_000;
    const candidates: { rootId: string; path: string; size: number; modifiedAt: number; id: string }[] = [];
    for (const root of this.roots) {
      const pending = [{ path: '', depth: 0 }]; let scanned = 0;
      while (pending.length && scanned < 1000 && candidates.length < 250) {
        const current = pending.shift()!;
        let listing;
        try { listing = await this.listDirectory(root.id, current.path); } catch { continue; }
        for (const entry of listing.entries) {
          scanned++;
          if (entry.kind === 'directory' && current.depth < 4) pending.push({ path: entry.path, depth: current.depth + 1 });
          if (entry.kind !== 'file' || !/\.log(?:\.\d+)?$/i.test(entry.name) || entry.modifiedAt >= cutoff) continue;
          const id = createHash('sha256').update(`${root.id}\0${entry.path}\0${entry.size}\0${entry.modifiedAt}`).digest('hex');
          candidates.push({ rootId: root.id, path: entry.path, size: entry.size ?? 0, modifiedAt: entry.modifiedAt, id });
        }
      }
    }
    return candidates.sort((a, b) => b.size - a.size);
  }

  async removeOldLogs(items: { rootId: string; path: string; id: string }[], days = 30) {
    if (items.length > 250) throw new ActionError('Too many cleanup items were selected.', 400);
    const fresh = await this.oldLogFiles(days);
    let deleted = 0; let bytes = 0;
    for (const item of items) {
      const candidate = fresh.find((entry) => entry.id === item.id && entry.rootId === item.rootId && entry.path === item.path);
      if (!candidate) throw new ActionError('A cleanup candidate changed. Refresh the preview before continuing.', 409);
      const { target } = await this.target(item.rootId, item.path);
      const stat = await lstat(target);
      if (!stat.isFile() || stat.mtimeMs >= Date.now() - days * 86_400_000 || !/\.log(?:\.\d+)?$/i.test(basename(target))) throw new ActionError('A cleanup candidate changed and was left in place.', 409);
      await unlink(target); deleted++; bytes += stat.size;
    }
    return { message: `Removed ${deleted} old log file(s).`, target: `${bytes} bytes released` };
  }

  async tailFile(rootId: string, path: string, lines = 200): Promise<string[]> {
    const { target } = await this.target(rootId, path);
    const info = await lstat(target).catch(() => null);
    if (!info?.isFile()) throw new ActionError('The selected log file is unavailable.', 404);
    const handle = await open(target, 'r');
    try {
      const size = (await handle.stat()).size;
      let position = size;
      let bytesRead = 0;
      let content = Buffer.alloc(0);
      while (position > 0 && bytesRead < maxTailBytes && (content.toString('utf8').split('\n').length <= lines + 1)) {
        const length = Math.min(8192, position, maxTailBytes - bytesRead);
        position -= length;
        const chunk = Buffer.alloc(length);
        const result = await handle.read(chunk, 0, length, position);
        if (!result.bytesRead) break;
        content = Buffer.concat([chunk.subarray(0, result.bytesRead), content]);
        bytesRead += result.bytesRead;
      }
      return content.toString('utf8').split(/\r?\n/).filter(Boolean).slice(-lines).map((line) => line.slice(0, 16_384));
    } finally { await handle.close(); }
  }

  async write(action: FileAction, input: Record<string, unknown>) {
    const rootId = stringValue(input.rootId);
    const path = stringValue(input.path);
    const { target, root } = await this.target(rootId, path, action === 'file.upload' || action === 'folder.create');
    if (action === 'folder.create') {
      await mkdir(target, { mode: 0o700 });
      return { message: 'Folder created.', target: relative(root, target).split(sep).join('/') };
    }
    if (action === 'file.delete' || action === 'folder.delete') {
      const stat = await lstat(target).catch(() => null);
      if (action === 'file.delete' && !stat?.isFile()) throw new ActionError('Select a regular file to delete.', 400);
      if (action === 'folder.delete' && !stat?.isDirectory()) throw new ActionError('Select a folder to delete.', 400);
      if (action === 'file.delete') await unlink(target); else await rmdir(target);
      return { message: action === 'file.delete' ? 'File deleted.' : 'Empty folder deleted.', target: relative(root, target).split(sep).join('/') };
    }
    if (action === 'file.rename') {
      const newPath = stringValue(input.newPath);
      const destination = await this.target(rootId, newPath, true);
      if (destination.root !== root) throw new ActionError('Files can only be renamed inside the same allowed root.', 400);
      if (target === root || destination.target === root) throw new ActionError('The allowed root itself cannot be changed.', 403);
      if (!await lstat(target).then((stat) => stat.isFile() || stat.isDirectory()).catch(() => false)) throw new ActionError('The selected file or folder is unavailable.', 404);
      if (await lstat(destination.target).then(() => true).catch(() => false)) throw new ActionError('A file or folder already exists at the new name.', 409);
      await rename(target, destination.target);
      return { message: 'File or folder renamed.', target: relative(root, destination.target).split(sep).join('/') };
    }
    const encoded = stringValue(input.contentBase64);
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) throw new ActionError('The uploaded file data is invalid.', 400);
    const content = Buffer.from(encoded, 'base64');
    if (content.length > maxUploadBytes) throw new ActionError('Uploads are limited to 3 MB.', 413);
    if (action === 'file.upload') {
      await writeFile(target, content, { flag: 'wx', mode: 0o600 });
      return { message: 'File uploaded.', target: relative(root, target).split(sep).join('/') };
    }
    const info = await lstat(target).catch(() => null);
    if (!info?.isFile() || content.length > maxTextBytes) throw new ActionError('Select a text file and keep edits below 512 KB.', 413);
    if (content.includes(0)) throw new ActionError('Binary files cannot be edited in the text editor.', 415);
    const temp = resolve(dirname(target), `.hbn-edit-${randomUUID()}.tmp`);
    try {
      await writeFile(temp, content, { flag: 'wx', mode: info.mode & 0o777 });
      const rechecked = await this.target(rootId, path);
      if (rechecked.target !== target || !(await lstat(target)).isFile()) throw new ActionError('The file changed while it was being saved.', 409);
      await rename(temp, target);
    } catch (error) {
      await unlink(temp).catch(() => undefined);
      throw error;
    }
    return { message: 'File saved.', target: relative(root, target).split(sep).join('/') };
  }

  private async canonicalRoot(root: Root): Promise<string> {
    const canonical = await realpath(root.path);
    if (blockedRoots.some((blocked) => within(canonical, resolve(blocked)) || within(resolve(blocked), canonical))) throw new ActionError('This configured file root is not permitted.', 403);
    const info = await lstat(root.path);
    if (info.isSymbolicLink()) throw new ActionError('Configured file roots cannot be symbolic links.', 403);
    return canonical;
  }

  private async target(rootId: string, value: string, allowMissingLeaf = false): Promise<{ target: string; root: string; configRoot: Root }> {
    const configured = this.roots.find((candidate) => candidate.id === rootId);
    if (!configured) throw new ActionError('Choose a configured file root.', 400);
    if (value.includes('\0') || value.includes('\\') || isAbsolute(value) || /^[A-Za-z]:/.test(value)) throw new ActionError('Use a relative path inside the selected root.', 400);
    const segments = value ? value.split('/') : [];
    if (segments.some((segment) => !segment || segment === '.' || segment === '..')) throw new ActionError('The path is not allowed.', 400);
    const root = await this.canonicalRoot(configured);
    const target = resolve(root, ...segments);
    if (!within(root, target)) throw new ActionError('The path escapes the selected root.', 403);
    let cursor = root;
    for (let index = 0; index < segments.length; index++) {
      cursor = resolve(cursor, segments[index]!);
      const final = index === segments.length - 1;
      const info = await lstat(cursor).catch(() => null);
      if (!info) {
        if (allowMissingLeaf && final) continue;
        throw new ActionError('The requested path does not exist.', 404);
      }
      if (info.isSymbolicLink()) throw new ActionError('Symbolic links are not followed by the file manager.', 403);
      if (!final && !info.isDirectory()) throw new ActionError('A parent path is not a directory.', 400);
    }
    if (allowMissingLeaf && segments.length > 0 && !await lstat(dirname(target)).then((info) => info.isDirectory()).catch(() => false)) throw new ActionError('The parent folder is unavailable.', 404);
    return { target, root, configRoot: configured };
  }
}

function within(parent: string, child: string): boolean { const path = relative(parent, child); return path === '' || path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path); }
function stringValue(value: unknown): string { if (typeof value !== 'string' || value.length > 8_000) throw new ActionError('A file operation parameter is invalid.', 400); return value; }
