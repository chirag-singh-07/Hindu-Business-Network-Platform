# VPS Panel API — Phases 1 and 2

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
| `GET /api/stream/stats` | Read-only WebSocket | Snapshot on connect, then `{ type: "sample", sample }` every 10 seconds |
| `POST /api/actions/challenge` | Session-write + admin scope | `{ action, parameters }`; returns action description and 60-second nonce |
| `POST /api/actions/execute` | Step-up by default | `{ approval: { nonce, action, parameters, vpsPassword, totpCode? } }`; Phase 2 actions: project controls/deletion, UFW rule add/delete, fail2ban unban |

## Metrics sample

`sample` contains `sampledAt`, `cpuPercent`, `cpuCores[]`, `memoryUsed`, `memoryTotal`, `swapUsed`, `swapTotal`, `load[1m,5m,15m]`, `uptimeSeconds`, network receive/transmit byte totals and per-second rates, disk mount/used/total/percent records, and host hostname/address/platform/distro/release/kernel/architecture/timezone fields. `host.address` is a directly assigned non-private IPv4 address or `Not available`; no third-party IP lookup occurs.

## Step-up request binding

The server hashes normalized action parameters with stable key ordering and stores only a hash of a random nonce. The nonce is scoped to the authenticated administrator, exact action and parameter hash, expires after 60 seconds, and is atomically consumed before password verification. Rejected/replayed nonces cannot execute. Password values never enter the audit table. Five failed OS-password/TOTP attempts lock step-up access for 15 minutes. If Telegram bot token and chat ID are both set, the lockout triggers a bounded best-effort notification.

## Future route requirement

Phase 2 action parameters are strict schemas. Project controls accept only current discovered IDs, and systemd control accepts only `hbn-` or `project-` service names (never the panel or core services). PM2 delete removes only the manager entry, not files. Firewall deletion is limited to a unique exact port rule from Anywhere and rechecks its fingerprint; configured SSH and panel HTTPS allow rules cannot be removed, and deny rules cannot target those ports. Fail2ban unban rechecks the current jail/IP pair. Every operation uses a fixed executable and argument array with shell disabled; arbitrary command strings and user-controlled shell interpolation are prohibited.

UFW/fail2ban status may be unreadable to the service account on a production host. Do not add passwordless sudo to the runtime account merely for read visibility. Future phases must continue using explicit backend action IDs, strict schemas, executable/argument allowlists and target/path authorization. Only read endpoints may explicitly opt into `read-only`.
