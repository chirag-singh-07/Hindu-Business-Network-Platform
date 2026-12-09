import * as dns from 'node:dns';

/**
 * On some Windows setups Node's c-ares resolver defaults to 127.0.0.1,
 * causing SRV lookups for `mongodb+srv://` URIs to fail with ECONNREFUSED.
 */
export function ensureSrvDnsInDevelopment(mongoUri?: string): void {
  if (
    process.env.NODE_ENV === 'production' ||
    !mongoUri?.startsWith('mongodb+srv://')
  ) {
    return;
  }

  const servers = dns.getServers();
  const onlyLoopback =
    servers.length === 0 ||
    servers.every((server) => server === '127.0.0.1' || server === '::1');

  if (onlyLoopback) {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
  }
}
