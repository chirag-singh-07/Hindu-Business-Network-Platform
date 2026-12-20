# HBN VPS Panel — Phases 1–6

A self-hosted administrator dashboard for one Linux VPS. It includes first-run administrator enrollment, mandatory TOTP, one-use recovery codes, host metrics, project/process and port inventory, guarded manager controls, UFW/fail2ban, bounded live logs, a restricted file manager, Docker, Nginx reverse proxy/certificates, validated cron editing, selected APT updates, local backups, an optional monitored web terminal, an audit log, and per-request password step-up.

The panel runs as a separate app and does not change the HBN member platform, its database, or its authentication. Its own local SQLite database stores only panel accounts, encrypted TOTP secrets, hashed bootstrap/session/recovery tokens, bounded metrics history, and audit events.

## Current scope

- React 19, Vite, TypeScript, Tailwind CSS 4 and Lucide icons.
- Fastify 5, TypeScript, SQLite (`better-sqlite3`), Argon2id passwords, TOTP, Helmet, CSRF cookies, rate limits and WebSockets.
- Dashboard: total/per-core CPU, memory, swap, load, uptime, directly assigned public IPv4 when available, disk mounts, network totals/rates, OS/kernel/host/timezone, and 1 hour / 24 hour / 7 day charts.
- Metrics are sampled every 10 seconds and retained for seven days. Charts downsample history to a bounded number of points.
- No panel password grants write access. The central Fastify policy treats unspecified API routes as step-up protected; routes opt into public, session read, or explicitly read-only access.
- Each protected action has a 60-second one-use challenge bound to the user, action, and exact parameters. The VPS account password is requested for each operation. Commands receive it only on stdin, and sudo timestamps are invalidated after use. Destructive actions require a fresh TOTP code too.
- Account activation requires a valid TOTP and VPS password. The dashboard session has an eight-hour timeout. Setup/login attempts and step-up failures are audited and rate limited. Optional Telegram lockout alerts require both Telegram values in `.env`.
- Dark theme is default; light theme is available. Layout adapts to mobile/tablet and respects reduced-motion preferences.
- Phase 2 discovers PM2 applications, Docker containers, and only `hbn-*.service` / `project-*.service` systemd units. It reports process metrics and associated ports where the host exposes them. PM2 process entries can be removed without touching their files.
- The ports view identifies bind address, process/project, and local/private/public exposure. Public listeners outside configured SSH, HTTP, and HTTPS ports are highlighted.
- The firewall view reports UFW rules and fail2ban jails/banned addresses when readable by the panel account. Add/remove UFW rules and fail2ban unban operations use fixed command argument lists. Destructive changes require a fresh password and TOTP with a one-use, parameter-bound challenge.
- Project controls are limited to freshly rediscovered PM2 IDs, Docker container IDs, and approved project systemd units. Docker/systemd changes use password-fed sudo; arbitrary shell, custom commands, project file deletion, and Git deployment are not exposed.
- Phase 3 logs include bounded PM2, Docker, approved project-systemd, Nginx and configured-root file sources; search, severity filtering, pause/resume, auto-scroll, download and a live WebSocket tail. File tail reads are capped at 1 MB.
- Phase 4 storage includes root usage and largest-file summaries, bounded folder browsing, upload/download, rename/delete, folder creation, empty-folder deletion and a Monaco text editor. Default roots are `/srv,/var/log`; configure with `PANEL_FILE_ROOTS`. Critical system roots, symlinks, traversal and paths outside configured roots are blocked. Uploads are capped at 3 MB, editor files at 512 KB, downloads at 10 MB, and usage scans at depth 3 / 5,000 entries.
- Storage cleanup previews support old logs, journald retention, APT cache, current-user PM2 logs, dangling Docker images/volumes and old direct `/tmp` files. Destructive cleanup requires password plus TOTP and rechecks targets; deleting Docker volumes permanently removes their data.
- Docker has bounded container/image/volume/Compose inventory and existing fixed container controls. Nginx actions generate fixed reverse-proxy configuration from validated hostname and port values, run `nginx -t`, then reload; Certbot receives fixed arguments. Cron editing validates the submitted table before installing it. APT upgrades can only target packages shown in a fresh preview.
- Local backups archive one configured file-manager root/path (up to 10 GiB, with free-space checks) plus a consistent SQLite snapshot. Daily schedules are stored without an OS password; archives are signed and retained to seven per selected path. Restores overlay files into the original folder and require password plus TOTP. The SQLite snapshot is downloadable but is not swapped into the live database. S3 is not configured.
- The web terminal is off by default, uses a one-use ticket after password+TOTP, permits one shell per admin, and closes after five minutes without input. It runs with the panel account's privileges and does not audit typed commands. Enable only when needed and disable afterward.
- Optional Telegram host alerts cover configured CPU, memory and disk thresholds, configured systemd services, and action-authentication lockouts. Thresholds and service names are set in `/etc/hbn-vps-panel/panel.env`; delivery is best effort. SSH failed-login counting and email delivery are not implemented.
- `deploy/install.sh` supports Ubuntu 22.04/24.04 LTS, sets up Node.js 24, a dedicated sudo-protected account, local SQLite/backups, a loopback-only systemd service, Nginx TLS proxy and Certbot. It preserves existing UFW policy and only adds ports when UFW is already active. `deploy/update.sh` fetches `main` fast-forward-only, checks, builds, switches release and verifies health.

The panel does **not** provide arbitrary commands through manager actions, Git deploys from the UI, project file deletion, broad filesystem access, arbitrary Nginx file editing, remote backup storage, or payment/business functions. APT updates only cover packages selected from a fresh preview. UFW and fail2ban status may be unavailable when Linux restricts unprivileged reads; no passwordless sudo rule is added to enable visibility.

## Requirements

- Node.js **24 LTS** and npm. Node.js 20, which the original draft named, reached end of life in April 2026; the approved implementation uses the current supported LTS line.
- Linux is required for production. The panel process must run as its dedicated non-root account with password-protected sudo access and no `NOPASSWD` rule. The UI can be developed on Windows, but OS password verification and end-to-end step-up require Linux. Automated tests inject a verifier and do not validate `sudo`.
- A reverse proxy must provide HTTPS for production. The Node service refuses non-loopback binds; bind it to `127.0.0.1` and proxy from Nginx.

## Local development

From this directory:

```sh
cp .env.example .env
```

Set `PANEL_ENCRYPTION_KEY` to 32 random bytes encoded as 64 hexadecimal characters. For example, on Linux/macOS:

```sh
openssl rand -hex 32
```

Then install and start the two development processes in separate terminals:

```sh
npm ci
npm run dev:server
npm run dev:client
```

Open `http://127.0.0.1:4173`. Vite proxies `/api` and WebSocket traffic to `http://127.0.0.1:4030`. Run `npm run bootstrap:token` in another terminal and paste the one-time, ten-minute token into the first-run setup form. Keep the token private; it is printed only once. Scan the QR code, then complete setup with the current TOTP and the OS account password. On Windows, the injected verifier is used only by tests; the real production verifier intentionally returns false.

For first-run setup against a locally launched development server, start the API after configuring `.env`, then generate the token:

```sh
npm run bootstrap:token
```

## Production build

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm audit --audit-level=moderate
```

Run the compiled server from `server/` so its default static-file lookup resolves `../client/dist`, or set up an equivalent static root when packaging. Production environment must include `NODE_ENV=production`, `HOST=127.0.0.1`, the encryption key, and the exact public HTTPS origin in `PANEL_ORIGIN`. Configure Nginx TLS 1.2+, HTTP-to-HTTPS redirect, HSTS and WebSocket proxy headers. Do not expose port 4030 publicly.

## Fresh Ubuntu deployment

1. Create DNS A/AAAA records for the panel hostname and allow inbound SSH, HTTP and HTTPS at the provider firewall. Keep SSH access available from your current address.
2. Review `deploy/install.sh`, `deploy/update.sh`, the systemd unit and Nginx template before running. The installer supports Ubuntu 22.04/24.04 LTS and requires explicit `INSTALL` confirmation. It does not enable UFW or remove existing rules.
3. Copy this repository or its `vps-panel/deploy` directory to the VPS, then run `sudo bash deploy/install.sh`. The script installs dependencies, builds the app, configures TLS and starts the loopback service. Certbot needs working public DNS and HTTP reachability.
4. Create the first-admin token with the command printed by the installer. Enroll TOTP and save the one-use recovery codes.
5. Confirm HTTPS login, WebSocket dashboard/logs, sudo permissions, file-root access, Telegram alerts and a backup/restore drill on a disposable folder before operational use. Never grant passwordless sudo.
6. For updates, run `sudo bash /opt/hbn-vps-panel/repo/vps-panel/deploy/update.sh`. Keep `/etc/hbn-vps-panel/panel.env`, `/var/lib/hbn-vps-panel` and `/var/backups/hbn-vps-panel` intact.

The generic installer has not been executed against a live Ubuntu VPS. The shared-host installer and release update script have been used on the HBN VPS; first-admin enrollment, protected actions, browser/device acceptance and a recovery drill remain required before production acceptance.

On a shared VPS that already has an isolated Node 24 at `/opt/hbn-node/bin`, the scripts select that runtime instead of replacing the system Node version. The panel systemd unit starts from the built `server/` directory so it can serve the built client. The update script verifies both the API and UI and restores the previous panel release when the health check fails. The generic installer still installs missing host packages; inspect it before running on a server with unrelated sites. A panel-only manual installation can reuse existing Nginx and Certbot without upgrading those shared packages. The dedicated `hbn-panel` account needs its own OS password for setup and protected actions; set it privately on the VPS, never in the repository or chat.

For an existing host with Nginx, Certbot, sudo and `/opt/hbn-node/bin/node` already installed, use `sudo bash vps-panel/deploy/install-shared-host.sh panel.hindubusinessnetwork.in <VPS IPv4>`. This script checks DNS and port 4030, builds in a separate `/opt/hbn-vps-panel` tree, starts only `hbn-vps-panel.service`, and adds only the panel Nginx site. It does not run APT or change UFW. After HTTP health checks, issue the panel certificate with `sudo certbot --nginx -d panel.hindubusinessnetwork.in --redirect` using a real notification email, then test HTTPS. Set the `hbn-panel` account password from your own private SSH terminal with `sudo passwd hbn-panel`; it is distinct from the web login password. Generate a one-use web setup token with `sudo bash /opt/hbn-vps-panel/current/deploy/bootstrap-token.sh`, then complete the browser setup and TOTP enrollment. The token expires after ten minutes and must never be sent in chat. Keep the new encryption key in `/etc/hbn-vps-panel/panel.env` backed up privately. Later updates use `sudo bash /opt/hbn-vps-panel/repo/vps-panel/deploy/update.sh`.

On the HBN VPS, the panel was installed from `main` in `/opt/hbn-vps-panel`, with private configuration and SQLite storage outside the code release. `panel.hindubusinessnetwork.in` has HTTPS and redirects HTTP. The release updater passed Linux checks, switched to the new release and checked both API and UI; a failed update also restored the prior healthy release during deployment. Host metrics now persist after the systemd unit allowed local network-interface discovery. The initial setup endpoint still reports that first-admin enrollment is required; no privileged panel action has been run. The local native Linux dependencies are included in the lockfile so future `npm ci` builds work on Ubuntu x64. The current file-manager root is narrowed to the panel's own `/opt/hbn-vps-panel` tree during initial rollout.

## Configuration

See `.env.example`. `DATABASE_PATH` defaults to `./data/vps-panel.sqlite`; the process creates a private data directory, enables SQLite WAL, and applies restrictive file permissions where supported. Back up the database only while preserving access controls. The encryption key is needed to decrypt the TOTP secret; store it separately from the database and retain a secure backup.

Optional Telegram lockout notifications need both `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`. If omitted, the panel still records lockouts in the audit log. Delivery is best-effort and never blocks a protected action response.

## Security model

- Initial setup uses a hashed, expiring one-time bootstrap token generated on the server shell.
- Passwords use Argon2id. TOTP secrets are encrypted with AES-256-GCM. Recovery and session tokens are stored as hashes. Recovery codes are shown once and individually consumed.
- Session cookie: HttpOnly, SameSite=Strict; CSRF cookie/header pair protects all writes. Production cookie names use the `__Host-` prefix and Secure flag.
- All API routes require an access classification. Unknown API routes default to action step-up protection. Public routes are explicitly marked; dashboard/history/audit and the WebSocket stream are explicitly read-only.
- Each action challenge binds the action and stable parameter hash, expires after 60 seconds, and can be consumed once. Five failed password/TOTP checks lock step-up access for 15 minutes.
- The action password is excluded from logs and audit events. It is sent on each individual HTTPS request, never stored in browser storage, session state, environment, or SQLite.
- Production write requests require the exact configured Origin and HTTPS. WebSocket stream requests also validate Origin. Helmet supplies a same-origin CSP and strict browser security headers.
- Session and account login failures are rate limited and temporarily locked by username/IP hash.

## API overview

The API is served at the same origin under `/api`:

| Route | Access | Purpose |
|---|---|---|
| `GET /api/health` | Public | Process liveness |
| `GET /api/setup/status` | Public | First administrator required? |
| `POST /api/setup/start` | Public, rate limited | Consume one-time token and begin TOTP enrollment |
| `GET /api/setup/enrollment` | Setup session | Reload the enrollment QR after refresh |
| `POST /api/setup/challenge` | Setup session + CSRF | Create completion approval nonce |
| `POST /api/setup/complete` | Setup session + password + TOTP | Activate the first admin and issue recovery codes |
| `POST /api/auth/login` | Public, rate limited | Username/password plus TOTP or recovery code |
| `GET /api/auth/session` | Session | Read session scope and expiry |
| `POST /api/auth/logout` | Session + CSRF | Revoke current session |
| `GET /api/dashboard` | Read-only admin | Latest system metrics |
| `GET /api/metrics/history?range=1h\|24h\|7d` | Read-only admin | Bounded chart history |
| `GET /api/audit` | Read-only admin | Latest 100 audit events |
| `GET /api/projects` | Read-only admin | Bounded detected PM2, Docker, and approved systemd inventory |
| `GET /api/ports` | Read-only admin | Host listening sockets with exposure warnings |
| `GET /api/firewall` | Read-only admin | UFW and fail2ban status when readable; configured protected ports |
| `GET /api/logs/sources`, `/api/logs/tail` | Read-only admin | Bounded discovered log sources and filtered tail |
| `GET /api/stream/logs?sourceId=…` | Read-only WebSocket | Bounded initial snapshot and live appended lines |
| `GET /api/storage/*` | Read-only admin | Configured-root file browsing, bounded reads/downloads/usage and cleanup preview |
| `GET /api/stream/stats` | Read-only admin | Authenticated WebSocket telemetry |
| `POST /api/actions/challenge` | Admin session + CSRF | Describe an allowlisted action and issue nonce |
| `POST /api/actions/execute` | Step-up by default | Execute an approved metrics, project, firewall, file manager or cleanup operation |

## Testing and current limits

`server/test/setup.test.ts` exercises first-run setup, TOTP activation, scope upgrade, invalid tokens, and action nonce binding/replay. `server/test/phase2.test.ts` covers critical-port protection, conservative rule deletion, blocked SSH deny rules, and stale project rejection. `server/test/file-manager.test.ts` covers traversal, in-root file changes, empty-folder deletion and symlink behavior (symlink test skipped on Windows). Tests do not validate Linux `sudo`, real service logs, filesystem permissions, a live VPS, or an HTTPS proxy.

The interface address is a public IPv4 only when a non-private IPv4 is directly assigned to a host interface; cloud NAT setups show “Not available” instead of calling a third-party IP lookup service. The panel currently has one administrator and one server target. Linux inventory, sudo, UFW/fail2ban privileges, actual process changes, production deployment, and browser/device acceptance remain unverified on the target VPS.
