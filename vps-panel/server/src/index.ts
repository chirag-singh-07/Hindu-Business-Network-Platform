import { config } from './config.js';
import { buildApp } from './app.js';

if (!['127.0.0.1', '::1'].includes(config.HOST)) {
  throw new Error('VPS Panel must bind to loopback. Use Nginx for public HTTPS access.');
}
if (config.isProduction && process.platform !== 'linux') {
  throw new Error('Production VPS Panel runtime is supported on Linux only.');
}

const app = await buildApp();
try {
  const address = await app.listen({ host: config.HOST, port: config.PORT });
  app.log.info({ address }, 'VPS Panel listening on loopback');
} catch (error) {
  app.log.error({ errorName: error instanceof Error ? error.name : 'unknown' }, 'VPS Panel failed to start');
  await app.close();
  process.exitCode = 1;
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => { void app.close().finally(() => process.exit(0)); });
}
