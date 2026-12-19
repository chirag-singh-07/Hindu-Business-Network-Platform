import { resolve } from 'node:path';

process.env.NODE_ENV = 'test';
process.env.PANEL_ENCRYPTION_KEY = 'a'.repeat(64);
process.env.DATABASE_PATH = resolve(process.cwd(), '../data/vitest-vps-panel.sqlite');
