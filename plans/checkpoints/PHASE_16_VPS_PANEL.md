# Phase 16 — Standalone VPS Management Panel

**Status:** Phase 1 implementation complete; owner review/run-through pending. **Started:** 2026-12-19.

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

Owner reviews and runs Phase 1 before any Phase 2 work. Next: projects, ports and firewall. This checkpoint does not authorize Phase 2 implementation by itself.
