import { EventEmitter } from 'node:events';
import * as os from 'node:os';
import si from 'systeminformation';
import { db } from './database.js';
import { config } from './config.js';
import { evaluateSystemAlerts } from './alerts.js';

export type MetricsSample = {
  sampledAt: number;
  cpuPercent: number;
  cpuCores: number[];
  memoryUsed: number;
  memoryTotal: number;
  swapUsed: number;
  swapTotal: number;
  load: [number, number, number];
  uptimeSeconds: number;
  networkRxBytes: number;
  networkTxBytes: number;
  networkRxPerSec: number;
  networkTxPerSec: number;
  disks: { mount: string; used: number; total: number; percent: number }[];
  host: { hostname: string; address: string; platform: string; distro: string; release: string; kernel: string; arch: string; timezone: string };
};

const events = new EventEmitter();
let previousNetwork: { at: number; rx: number; tx: number } | undefined;
let collection: Promise<MetricsSample> | undefined;
let timer: NodeJS.Timeout | undefined;

export class MetricsService {
  async collectNow(): Promise<MetricsSample> {
    if (collection) return collection;
    collection = this.collect();
    try { return await collection; } finally { collection = undefined; }
  }

  private async collect(): Promise<MetricsSample> {
    const [cpu, memory, filesystems, network, osInfo, time] = await Promise.all([
      si.currentLoad(), si.mem(), si.fsSize(), si.networkStats(), si.osInfo(), si.time(),
    ]);
    const now = Date.now();
    const rx = network.reduce((sum, item) => sum + (item.rx_bytes || 0), 0);
    const tx = network.reduce((sum, item) => sum + (item.tx_bytes || 0), 0);
    const seconds = previousNetwork ? Math.max(0.001, (now - previousNetwork.at) / 1000) : 0;
    const sample: MetricsSample = {
      sampledAt: now,
      cpuPercent: clamp(cpu.currentLoad),
      cpuCores: cpu.cpus.map((core) => clamp(core.load)),
      memoryUsed: memory.active || memory.used,
      memoryTotal: memory.total,
      swapUsed: memory.swapused,
      swapTotal: memory.swaptotal,
      load: [os.loadavg()[0] ?? 0, os.loadavg()[1] ?? 0, os.loadavg()[2] ?? 0],
      uptimeSeconds: Math.floor(os.uptime()),
      networkRxBytes: rx,
      networkTxBytes: tx,
      networkRxPerSec: previousNetwork ? Math.max(0, (rx - previousNetwork.rx) / seconds) : 0,
      networkTxPerSec: previousNetwork ? Math.max(0, (tx - previousNetwork.tx) / seconds) : 0,
      disks: filesystems.filter((disk) => disk.size > 0).map((disk) => ({
        mount: disk.mount, used: disk.used, total: disk.size, percent: clamp(disk.use),
      })),
      host: {
        hostname: os.hostname(), address: primaryAddress(), platform: osInfo.platform, distro: osInfo.distro,
        release: osInfo.release, kernel: osInfo.kernel, arch: osInfo.arch,
        timezone: time?.timezoneName || config.PANEL_TIMEZONE,
      },
    };
    previousNetwork = { at: now, rx, tx };
    this.persist(sample);
    events.emit('sample', sample);
    void evaluateSystemAlerts(sample).catch(() => process.stderr.write('VPS Panel alert evaluation failed.\n'));
    return sample;
  }

  private persist(sample: MetricsSample): void {
    db.prepare(`INSERT OR REPLACE INTO metric_samples(sampled_at, cpu_percent, cpu_cores, memory_used, memory_total,
      swap_used, swap_total, load_1, load_5, load_15, uptime_seconds, network_rx_bytes, network_tx_bytes,
      network_rx_per_sec, network_tx_per_sec, disks, host)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(sample.sampledAt, sample.cpuPercent, JSON.stringify(sample.cpuCores), sample.memoryUsed, sample.memoryTotal,
        sample.swapUsed, sample.swapTotal, ...sample.load, sample.uptimeSeconds, sample.networkRxBytes,
        sample.networkTxBytes, sample.networkRxPerSec, sample.networkTxPerSec, JSON.stringify(sample.disks), JSON.stringify(sample.host));
    db.prepare('DELETE FROM metric_samples WHERE sampled_at < ?').run(Date.now() - config.metricRetentionDays * 86_400_000);
  }

  start(): void {
    void this.collectNow().catch((error: unknown) => console.error('Initial metrics sample failed:', safeError(error)));
    timer = setInterval(() => {
      void this.collectNow().catch((error: unknown) => console.error('Metrics sample failed:', safeError(error)));
    }, config.metricIntervalMs);
    timer.unref();
  }

  stop(): void { if (timer) clearInterval(timer); }

  subscribe(listener: (sample: MetricsSample) => void): () => void {
    events.on('sample', listener);
    return () => events.off('sample', listener);
  }

  latest(): MetricsSample | null {
    const row = db.prepare('SELECT * FROM metric_samples ORDER BY sampled_at DESC LIMIT 1').get() as Record<string, unknown> | undefined;
    return row ? this.fromRow(row) : null;
  }

  history(range: '1h' | '24h' | '7d'): MetricsSample[] {
    const duration = range === '1h' ? 3_600_000 : range === '24h' ? 86_400_000 : 604_800_000;
    const start = Date.now() - duration;
    const bucket = Math.max(config.metricIntervalMs, Math.ceil(duration / 900 / 1000) * 1000);
    const buckets = db.prepare(`SELECT MAX(sampled_at) AS sampled_at FROM metric_samples
      WHERE sampled_at >= ? GROUP BY CAST(sampled_at / ? AS INTEGER) ORDER BY sampled_at DESC LIMIT 900`)
      .all(start, bucket) as { sampled_at: number }[];
    if (buckets.length === 0) return [];
    const placeholders = buckets.map(() => '?').join(',');
    const rows = db.prepare(`SELECT * FROM metric_samples WHERE sampled_at IN (${placeholders}) ORDER BY sampled_at ASC`)
      .all(...buckets.map((item) => item.sampled_at)) as Record<string, unknown>[];
    return rows.map((row) => this.fromRow(row));
  }

  private fromRow(row: Record<string, unknown>): MetricsSample {
    return {
      sampledAt: Number(row.sampled_at), cpuPercent: Number(row.cpu_percent), cpuCores: JSON.parse(String(row.cpu_cores)) as number[],
      memoryUsed: Number(row.memory_used), memoryTotal: Number(row.memory_total), swapUsed: Number(row.swap_used), swapTotal: Number(row.swap_total),
      load: [Number(row.load_1), Number(row.load_5), Number(row.load_15)], uptimeSeconds: Number(row.uptime_seconds),
      networkRxBytes: Number(row.network_rx_bytes), networkTxBytes: Number(row.network_tx_bytes),
      networkRxPerSec: Number(row.network_rx_per_sec), networkTxPerSec: Number(row.network_tx_per_sec),
      disks: JSON.parse(String(row.disks)) as MetricsSample['disks'], host: JSON.parse(String(row.host)) as MetricsSample['host'],
    };
  }
}

function primaryAddress(): string {
  const interfaces = Object.values(os.networkInterfaces()).flatMap((entries) => entries ?? []);
  const publicV4 = interfaces.find((entry) => entry.family === 'IPv4' && !entry.internal && !isPrivateIPv4(entry.address));
  return publicV4?.address ?? 'Not available';
}

function isPrivateIPv4(address: string): boolean {
  const [a, b] = address.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || a === 169 && b === 254 || a === 172 && b !== undefined && b >= 16 && b <= 31 || a === 192 && b === 168;
}

function clamp(value: number): number { return Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)); }
function safeError(error: unknown): string { return error instanceof Error ? error.name : 'unknown'; }

export const metrics = new MetricsService();
