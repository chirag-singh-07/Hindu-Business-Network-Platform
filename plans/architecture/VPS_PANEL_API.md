# VPS Panel API — Phases 1–6

The standalone API and its access policy are implemented in `vps-panel/server/src/app.ts`. All routes use same-origin `/api` paths. JSON error format is `{ "error": { "status": number, "message": string, "requestId": string } }`. Responses containing session/setup data are marked `Cache-Control: no-store`.

## Access policy

Each route receives one of these classifications. An API route without an explicit classification defaults to `step-up`.

| Classification | Requirements |
|---|---|
| `public` | No panel session; endpoint-specific rate limits apply |
| `session-read` | Valid session; setup-scoped session accepted for setup resume |
| `read-only` | Active administrator session; no write token needed |
| `session-write` | Valid session, exact CSRF cookie/header match; route checks setup/admin scope |
| `setup-step-up` | Setup session, CSRF, one-use approval, OS password and fresh TOTP |
| `step-up` | Active administrator session, CSRF, one-use approval and OS password; destructive actions also require TOTP |

Production write requests require HTTPS and exact `Origin: PANEL_ORIGIN`. Production WebSocket requests require the matching origin. The API binds to loopback only.

## Routes

| Method and path | Access | Request / response |
|---|---|---|
| `GET /api/health` | Public | `{ status: "ok", service: "vps-panel" }` |
| `GET /api/setup/status` | Public | `{ setupRequired: boolean }` |
| `POST /api/setup/start` | Public, 6/15 min | `{ bootstrapToken, username, password }`; creates setup session cookies and returns TOTP secret/QR once |
| `GET /api/setup/enrollment` | Setup session | Reloads the encrypted stored TOTP secret and QR with no-store response |
| `POST /api/setup/challenge` | Session-write + setup scope | `{}`; returns one-use nonce bound to `account.setup` and current user ID |
| `POST /api/setup/complete` | Setup-step-up | `{ nonce, vpsPassword, totpCode }`; activates account, switches session to admin scope, rotates CSRF and returns eight recovery codes once |
| `POST /api/auth/login` | Public, 10/15 min | `{ username, password, totpCode? , recoveryCode? }`; returns admin identity and session cookies |
| `GET /api/auth/session` | Session-read | `{ user, scope, expiresAt }` |
| `POST /api/auth/logout` | Session-write | `{}`; revokes current session and clears cookies |
| `GET /api/dashboard` | Read-only | `{ sample, serverTime, timezone, live }` |
| `GET /api/metrics/history?range=1h\|24h\|7d` | Read-only | `{ range, samples }`; max 900 downsampled points |
| `GET /api/audit` | Read-only | Latest 100 security event metadata, no credential fields |
| `GET /api/projects` | Read-only | Bounded PM2/Docker/approved project systemd inventory; includes manager ID, status, resource hints, and known ports |
| `GET /api/ports` | Read-only | Bounded host listeners with process, project association when known, and local/private/public exposure classification |
| `GET /api/firewall` | Read-only | UFW rules and fail2ban jail/banned IP status when readable; includes configured `sshPort` and `panelHttpsPort` |
| `GET /api/logs/sources` | Read-only | Bounded, cached list of detected PM2, Docker, approved systemd, Nginx and configured-root log files |
| `GET /api/logs/tail?sourceId=…&lines=200&search=…` | Read-only | Last 1–1000 bounded lines for a currently discovered source; file tails are capped at 1 MB |
| `GET /api/stream/logs?sourceId=…&lines=200` | Read-only WebSocket | Initial bounded log snapshot, then appended lines every two seconds; source is revalidated |
| `GET /api/storage/roots` | Read-only | Configured file roots and availability; symlink roots are rejected |
| `GET /api/storage/list?rootId=…&path=…` | Read-only | Up to 300 entries per directory; symlinks and non-regular entries are omitted |
| `GET /api/storage/read?rootId=…&path=…` | Read-only | UTF-8 text only, maximum 512 KB |
| `GET /api/storage/download?rootId=…&path=…` | Read-only | Regular file download, maximum 10 MB |
| `GET /api/storage/usage` | Read-only | Bounded directory scan (depth 3 / 5,000 entries), per-root usage and largest files |
| `GET /api/storage/cleanup` | Read-only | Cleanup preview with bounded target lists and estimates where available |
| `GET /api/docker` | Read-only | Bounded Docker containers, images, volumes and Compose projects |
| `GET /api/nginx`, `/api/nginx/test` | Read-only | Enabled proxy sites and current Nginx configuration validity |
| `GET /api/cron` | Read-only | Current panel account crontab |
| `GET /api/apt` | Read-only | Fresh package upgrade preview |
| `GET /api/backups` | Read-only | Available signed local archives and scheduled backup settings |
| `GET /api/backups/download?filename=…` | Read-only | Download a panel-recorded local backup archive |
| `GET /api/terminal/status` | Read-only | Whether optional web terminal is enabled |
| `GET /api/stream/terminal` | Authenticated WebSocket | One-use terminal ticket is sent as first frame, not in URL/logs |
| `GET /api/stream/stats` | Read-only WebSocket | Snapshot on connect, then `{ type: "sample", sample }` every 10 seconds |
| `POST /api/actions/challenge` | Session-write + admin scope | `{ action, parameters }`; returns action description and 60-second nonce |
| `POST /api/actions/execute` | Step-up by default | `{ approval: { nonce, action, parameters, vpsPassword, totpCode? } }`; project/firewall/file/cleanup, Docker/Nginx/cron/APT, local backup and terminal actions |

File actions are `file.upload`, `file.edit`, `file.rename`, `file.delete`, `folder.create`, and `folder.delete`. Mutations use the existing one-use action/parameter-bound approval and current VPS password; destructive changes also require TOTP. Uploads are capped at 3 MB, text edits at 512 KB, and folder deletion is empty-only. Cleanup supports old `.log` files under configured roots (30 days), journald history (30 days), APT cache, current-user PM2 logs, exact dangling Docker image/volume targets, and regular files directly under `/tmp` older than seven days. Cleanup requires password and TOTP.

Phase 5 operations include `cron.save` (validate before install), `apt.update`, `apt.upgrade` (fresh-preview selected names only), `nginx.site.add` (generated validated proxy config and test-before-enable), `nginx.config.test`, `nginx.reload`, `nginx.ssl.issue`, `backup.create`, `backup.schedule`, `backup.restore`, `terminal.toggle` and `terminal.open`. Destructive actions require password and TOTP. Backup restore overlays the chosen folder; the SQLite snapshot is not auto-restored into the live database. Terminal tickets are short-lived and single-use.

`PANEL_ALERT_CPU_PERCENT`, `PANEL_ALERT_MEMORY_PERCENT`, `PANEL_ALERT_DISK_PERCENT` and `PANEL_ALERT_SERVICES` configure Telegram threshold alerts; each condition is deduplicated for 30 minutes. Email and SSH failed-login counting are not implemented.

## Metrics sample

`sample` contains `sampledAt`, `cpuPercent`, `cpuCores[]`, `memoryUsed`, `memoryTotal`, `swapUsed`, `swapTotal`, `load[1m,5m,15m]`, `uptimeSeconds`, network receive/transmit byte totals and per-second rates, disk mount/used/total/percent records, and host hostname/address/platform/distro/release/kernel/architecture/timezone fields. `host.address` is a directly assigned non-private IPv4 address or `Not available`; no third-party IP lookup occurs.

## Step-up request binding

The server hashes normalized action parameters with stable key ordering and stores only a hash of a random nonce. The nonce is scoped to the authenticated administrator, exact action and parameter hash, expires after 60 seconds, and is atomically consumed before password verification. Rejected/replayed nonces cannot execute. Password values never enter the audit table. Five failed OS-password/TOTP attempts lock step-up access for 15 minutes. If Telegram bot token and chat ID are both set, the lockout triggers a bounded best-effort notification.

## Future route requirement

All operation parameters use strict schemas and OS calls use fixed executable/argument arrays with shell disabled; arbitrary command strings and user-controlled shell interpolation are prohibited. File operations reject absolute/traversal paths and symlinks and remain within `PANEL_FILE_ROOTS` (default `/srv,/var/log`). Critical system roots are rejected. File listings, reads, downloads, uploads, usage scans and cleanup target counts have explicit bounds. Do not expose broader roots or recursive deletion without a separately reviewed policy.

UFW/fail2ban status may be unreadable to the service account on a production host. Do not add passwordless sudo to the runtime account merely for read visibility. Future phases must continue using explicit backend action IDs, strict schemas, executable/argument allowlists and target/path authorization. Only read endpoints may explicitly opt into `read-only`.
