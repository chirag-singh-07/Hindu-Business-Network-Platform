import { db } from './database.js';
import { createBootstrapToken } from './security.js';

const active = db.prepare("SELECT COUNT(*) AS count FROM admin_users WHERE status = 'active'").get() as { count: number };
if (active.count > 0) {
  process.stderr.write('An active panel administrator already exists; bootstrap is closed.\n');
  process.exitCode = 1;
} else {
  const { token, expiresAt } = createBootstrapToken();
  process.stdout.write(`One-time setup token (expires ${new Date(expiresAt).toISOString()}):\n${token}\n`);
  process.stdout.write('Open the panel setup page and enter this token. Do not share or save it in project files.\n');
}
db.close();
