import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FileManagerService } from '../src/file-manager.js';

let root = '';
let files: FileManagerService;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'hbn-vps-files-'));
  files = new FileManagerService([root]);
});

afterEach(async () => { if (root) await rm(root, { recursive: true, force: true }); });

describe('Phase 4 file manager path safety', () => {
  it('rejects absolute and traversal paths', async () => {
    await expect(files.listDirectory('root-0', '../outside')).rejects.toThrow(/relative path|path is not allowed/i);
    await expect(files.listDirectory('root-0', join(root, 'file.txt'))).rejects.toThrow(/relative path/i);
  });

  it('supports bounded upload, text edit, rename, download, and delete inside one root', async () => {
    await files.write('folder.create', { rootId: 'root-0', path: 'release' });
    await files.write('file.upload', { rootId: 'root-0', path: 'release/readme.txt', contentBase64: Buffer.from('first').toString('base64') });
    expect((await files.readText('root-0', 'release/readme.txt')).content).toBe('first');
    await files.write('file.edit', { rootId: 'root-0', path: 'release/readme.txt', contentBase64: Buffer.from('updated').toString('base64') });
    await files.write('file.rename', { rootId: 'root-0', path: 'release/readme.txt', newPath: 'release/notes.txt' });
    expect((await files.download('root-0', 'release/notes.txt')).content.toString()).toBe('updated');
    expect((await readFile(join(root, 'release', 'notes.txt'))).toString()).toBe('updated');
    await files.write('file.delete', { rootId: 'root-0', path: 'release/notes.txt' });
    expect((await files.listDirectory('root-0', 'release')).entries).toHaveLength(0);
  });

  it.skipIf(process.platform === 'win32')('does not list or follow symlinks', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'hbn-vps-outside-'));
    try {
      await writeFile(join(outside, 'secret.txt'), 'private');
      await symlink(outside, join(root, 'shortcut'), 'dir');
      const listing = await files.listDirectory('root-0');
      expect(listing.entries.some((entry) => entry.name === 'shortcut')).toBe(false);
      await expect(files.readText('root-0', 'shortcut/secret.txt')).rejects.toThrow(/symbolic links/i);
    } finally { await rm(outside, { recursive: true, force: true }); }
  });

  it('limits folder deletion to empty directories', async () => {
    await mkdir(join(root, 'not-empty'));
    await writeFile(join(root, 'not-empty', 'keep.txt'), 'safe');
    await expect(files.write('folder.delete', { rootId: 'root-0', path: 'not-empty' })).rejects.toThrow();
    expect(await readFile(join(root, 'not-empty', 'keep.txt'), 'utf8')).toBe('safe');
  });
});
