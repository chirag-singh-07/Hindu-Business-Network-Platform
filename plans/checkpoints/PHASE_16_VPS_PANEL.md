# Phase 16 — Standalone VPS Management Panel

**Status:** Phase 2 implementation in progress at owner request. **Started:** 2026-12-19.

This is a separate VPS-control product, not an HBN member-platform authentication/API phase. Its approved architecture and data model are in `plans/architecture/ADR-005-VPS-MANAGEMENT-PANEL.md`; route contract is `plans/architecture/VPS_PANEL_API.md`.

## Phase 1 — Auth, step-up framework and dashboard

### Completed

- [x] Created standalone `vps-panel/` React/Vite/TypeScript and Fastify/TypeScript workspaces with exact dependency pins and npm lockfile.
- [x] Used local SQLite for panel users, hashed bootstrap/session/recovery/action tokens, CSRF hashes, action/login lockouts, audit events and bounded metrics history.
- [x] First-run admin requires a ten-minute one-use bootstrap token, Argon2id password, TOTP enrollment and OS password confirmation. Setup QR can be reloaded from the encrypted TOTP secret after browser refresh.
- [x] Login requires password + TOTP or a one-use recovery code. Recovery codes are displayed once. Session cookie is HttpOnly/SameSite=Strict, uses `__Host-` and Secure in production; writes require CSRF.
- [x] Implemented centralized route access classes. Unclassified API routes default to step-up. Metrics refresh is the only action currently executable and requires the OS account password each request; destructive actions require TOTP as well.
- [x] Nonce is one-use, expires in 60 seconds, and binds user + action + stable parameter hash. Five step-up failures lock for 15 minutes. Optional Telegram notification is available when configured.
- [x] Dashboard includes total/per-core CPU, RAM, swap, load, uptime, directly assigned public IPv4, OS/kernel, disk mounts, network totals/rates and timezone. Metrics history samples every 10 seconds, prunes at seven days, and offers downsampled 1h/24h/7d series. Authenticated WebSocket sends new samples.
- [x] Added responsive dark-first/light-toggle dashboard, audit view, loading/error states, accessible reduced-motion rule, Helmet/CSP, origin and HTTPS checks in production, loopback-only listener, no-store API responses, and sensitive request-log redaction.
- [x] Added `README.md`, `.env.example`, ADR, API contract, plan handoff and integration tests.

### Verification

- [x] `npm run lint` — passed (Biome checks unused imports/variables and explicit `any`).
- [x] `npm run typecheck` — passed (server and client).
- [x] `npm test` — passed, 3 integration tests.
- [x] `npm run build` — passed (server and static client).
- [x] Dependency install audit reported zero vulnerabilities.
- [x] `npm audit --audit-level=moderate` — zero reported vulnerabilities.
- [ ] Linux `sudo -S -k -v` / `sudo -K` behavior — not available in this Windows dev environment.
- [ ] HTTPS, Nginx, WebSocket proxy, real TOTP device, browser/mobile acceptance, target VPS resources and production deployment — not run.

### Security and scope limits

- Production uses the actual OS account password and must run under a dedicated non-root Linux account with password-protected sudo and no `NOPASSWD`. Development test uses an injected verifier only; do not treat tests as OS sudo validation.
- Phase 1 implements no project/process, port/firewall, file, Docker, logs, Nginx, cron, package manager, backup or terminal command. Do not expose arbitrary shell input. Introduce fixed command IDs, executable/argument allowlists, target/path policy and tests during later approved phases.
- The returned address is only a non-private IPv4 directly assigned to an interface. NAT/public address lookup is not implemented.
- Installer, systemd service template, Nginx template, update script and production hardening are Phase 6.

### Run locally

See `vps-panel/README.md`. Use Node 24 LTS. Copy `.env.example` to `.env`, create a 64-hex `PANEL_ENCRYPTION_KEY`, run `npm ci`, start API and client, and generate the bootstrap token via `npm run bootstrap:token`. Actual password step-up needs Linux; on this Windows host use the automated injected-verifier tests only.

### Exit gate and next phase

Phase 1 remains implemented; Linux sudo and deployment validation are still outstanding. Phase 2 is underway at the owner's request.

## Phase 2 — Projects, ports and firewall

### Implementation checklist

- [x] Discover PM2 processes, Docker containers and narrowly named project systemd services; correlate available process metrics and ports.
- [x] Add responsive project cards and current listening-port inventory with exposure warnings.
- [x] Add restricted project start/stop/restart/reload and PM2 entry removal. Re-discover the selected ID before executing; do not expose custom commands or remove project files.
- [x] Add UFW and fail2ban visibility where readable, fixed-argument firewall add/remove, and jail/IP revalidation before unban.
- [x] Require current VPS password for all actions; require TOTP for destructive operations; keep one-use, user/action/parameter-bound nonce checks and audit outcomes.
- [x] Protect configured SSH and panel HTTPS ports from blocking rules; restrict deletion to unique exact rules from Anywhere.
- [x] Run Phase 2 tests, lint, typecheck, production build and audit; record results below.
- [ ] Validate Linux process discovery, sudo, UFW/fail2ban permissions and actions on target VPS; Windows-only checks cannot establish runtime behavior.

### Phase 2 security and limitations

- Commands use fixed executable identifiers and argument arrays with `shell: false`. OS password is piped through stdin and cleared; sudo timestamp is invalidated after each operation. No passwordless sudo setup is introduced.
- UFW/fail2ban status may show unavailable when the service account lacks permission. Add a reviewed read-only deployment approach later; do not elevate runtime read access through broad sudo.
- Git deployment, custom commands, file deletion, generic shell, full project registration, and advanced UFW policies are outside this slice.

### Phase 2 verification

Windows development checks passed: `npm run lint`, `npm run typecheck`, `npm test` (7 tests), `npm run build`, `npm audit --audit-level=moderate` (0 vulnerabilities), and `git diff --check`. Linux runtime behavior is not verified: no live sudo/password prompt, PM2/Docker/systemd target, UFW/fail2ban permissions, actual mutation, TLS proxy, or browser/device acceptance was run. Confirm these on the target host before treating the panel as production ready.
