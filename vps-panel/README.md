# HBN VPS Panel — Phase 1

A self-hosted administrator dashboard for one Linux VPS. Phase 1 includes first-run administrator enrollment, mandatory TOTP, one-use recovery codes, a read-only live host dashboard, an audit log, and per-request password step-up for the implemented refresh action.

The panel runs as a separate app and does not change the HBN member platform, its database, or its authentication. Its own local SQLite database stores only panel accounts, encrypted TOTP secrets, hashed bootstrap/session/recovery tokens, bounded metrics history, and audit events.

## Phase 1 scope

- React 19, Vite, TypeScript, Tailwind CSS 4 and Lucide icons.
- Fastify 5, TypeScript, SQLite (`better-sqlite3`), Argon2id passwords, TOTP, Helmet, CSRF cookies, rate limits and WebSockets.
- Dashboard: total/per-core CPU, memory, swap, load, uptime, directly assigned public IPv4 when available, disk mounts, network totals/rates, OS/kernel/host/timezone, and 1 hour / 24 hour / 7 day charts.
- Metrics are sampled every 10 seconds and retained for seven days. Charts downsample history to a bounded number of points.
- No panel password grants write access. The central Fastify policy treats unspecified API routes as step-up protected; routes opt into public, session read, or explicitly read-only access.
- Implemented `metrics.refresh` has a 60-second one-use action challenge and asks for the VPS account password again. The supplied password is sent only in the HTTPS request body, redacted from request logging, piped to `sudo -S -k -v`, then the sudo credential timestamp is invalidated immediately.
- Account activation requires a valid TOTP and VPS password. The dashboard session has an eight-hour timeout. Setup/login attempts and step-up failures are audited and rate limited. Optional Telegram lockout alerts require both Telegram values in `.env`.
- Dark theme is default; light theme is available. Layout adapts to mobile/tablet and respects reduced-motion preferences.

Phase 1 does **not** run project, Docker, file, firewall, package-manager, Nginx, backup, cron, or terminal operations. Those actions must be introduced with strict allowlists, path/target validation, a reviewed sudo policy, and tests in their respective phases. There is no installer or production deployment automation yet; those are scheduled for Phase 6.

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
| `GET /api/stream/stats` | Read-only admin | Authenticated WebSocket telemetry |
| `POST /api/actions/challenge` | Admin session + CSRF | Describe an allowlisted action and issue nonce |
| `POST /api/actions/execute` | Step-up by default | Execute an approved action; Phase 1 allows metrics refresh only |

## Testing and current limits

`server/test/setup.test.ts` exercises first-run setup, TOTP activation, scope upgrade, invalid tokens, and action nonce binding/replay. These tests inject an OS-password verifier and do not validate Linux `sudo`, an actual HTTPS proxy, browser behavior, or a live VPS.

The interface address is a public IPv4 only when a non-private IPv4 is directly assigned to a host interface; cloud NAT setups show “Not available” instead of calling a third-party IP lookup service. The panel currently has one administrator and one server target. No production deployment has been performed.
