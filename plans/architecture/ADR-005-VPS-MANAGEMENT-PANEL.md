# ADR-005 — Self-hosted VPS management panel

- **Status:** Accepted
- **Date:** 2026-12-19
- **Scope:** Standalone `vps-panel/` app; unrelated to member/admin HBN credentials and MongoDB data.

## Decision

Build a separate same-origin React/Vite/TypeScript client and Fastify/TypeScript server using SQLite (`better-sqlite3`) for one self-managed Linux VPS. Use Node.js 24 LTS because the Node 20 line named in the initial draft is end-of-life. Serve the compiled static client from Fastify or the configured reverse proxy; bind the API to loopback only. Nginx terminates HTTPS. Use WebSockets for authenticated live telemetry.

The app has one initial administrator and one host target in Phase 1. Passwords use Argon2id. A mandatory TOTP secret is encrypted with AES-256-GCM using a separately managed 32-byte key. Session, bootstrap, recovery and action approval tokens are generated randomly and stored as hashes. SQLite uses WAL, foreign keys, bounded seven-day metrics retention, private directory/file permissions, and append-only audit records at the application layer.

## API and action policy

Every API route must be classified. Unclassified API routes default to step-up authorization. The explicit classes are public, session-read, read-only, session-write, step-up and setup-step-up. Write requests require a CSRF cookie/header pair. Production writes require HTTPS and an exact Origin match. The live WebSocket validates session and Origin.

The action approval is bound to the user, allowlisted action, stable parameter hash, and a 60-second one-use nonce. Each implemented action checks the OS password anew through `sudo -S -k -v`; it does not use NOPASSWD. The sudo timestamp is immediately invalidated with `sudo -K`. Password bytes are piped through stdin and cleared from the temporary buffer. Destructive actions require a fresh TOTP in addition to the password. Five step-up failures lock action execution for 15 minutes and optionally send a Telegram notification. No action password is retained in DB, cookie, browser storage, audit details, or request logs.

No arbitrary shell execution is permitted. Later phases must introduce command IDs with fixed executable paths and argument arrays, allowlisted targets, path traversal/symlink defenses, and explicit tests. Web terminal remains disabled until separately approved and built with a fresh password+TOTP gate and idle timeout.

## Phase 1 data model

| Table | Purpose | Sensitive data handling |
|---|---|---|
| `admin_users` | Single panel admin account, status, password hash, encrypted TOTP secret | Argon2id; AES-GCM; never exposed in public API |
| `bootstrap_tokens` | Expiring first-run enrollment token | SHA-256 hash only; one-use |
| `sessions` | Admin/setup session and CSRF hashes, expiry and last-seen | Hashes only; HttpOnly cookie carries opaque token |
| `recovery_codes` | One-time recovery codes | SHA-256 hashes; revealed once |
| `action_nonces` | One-use action approval and parameter binding | Token/parameter hashes; 60-second expiry |
| `action_failures`, `auth_failures` | Temporary failure windows and lockout deadlines | Username+IP hashed for login; admin ID for step-up |
| `audit_events` | Actor, action, target, IP, outcome, reason and timestamp | Never stores credential values |
| `metric_samples` | CPU, memory, swap, load, disk, network, host data | Pruned to seven days; dashboard is admin-only |

## Step-up flow

```mermaid
sequenceDiagram
  actor Admin
  participant UI as Browser UI
  participant API as Fastify API
  participant DB as SQLite
  participant OS as sudo / VPS account
  Admin->>UI: Select an action
  UI->>API: POST challenge (action + parameters, CSRF)
  API->>DB: Store nonce hash + action + parameter hash + expiry
  API-->>UI: Action description + one-time nonce
  Admin->>UI: Enter VPS password (and TOTP for destructive actions)
  UI->>API: HTTPS POST nonce + action + parameters + password (+ TOTP)
  API->>DB: Atomically validate and consume nonce
  API->>OS: sudo -S -k -v; password only on stdin
  OS-->>API: Password accepted/rejected
  API->>OS: sudo -K immediately removes cached credential timestamp
  API->>DB: Write outcome and audit metadata only
  API-->>UI: Result; UI clears password and closes prompt
```

## Consequences

- The panel can run on a small VPS without adding a separate database service.
- The initial panel password is not sufficient to execute server actions. It authorizes read-only dashboard access only.
- Linux `sudo` validation, actual proxy/TLS behavior and device/browser flows need verification on the deployment host; test mocks are not production evidence.
- A single instance is required for local SQLite state and in-process WebSocket fan-out. Multi-node hosting requires a different database and shared live-event design.
- Installation, Nginx/systemd automation and hardening are Phase 6, not Phase 1.

## Phase gates

1. **Auth, step-up framework, live dashboard** — implemented in `vps-panel/`; test and operational checks documented in `plans/checkpoints/PHASE_16_VPS_PANEL.md`.
2. **Projects, ports, firewall** — implemented in `vps-panel/`; Linux runtime validation remains pending.
3. **Logs** — implemented with bounded discovered sources, filtered tails and authenticated live updates; Linux runtime validation remains pending.
4. **Storage and file manager** — implemented with configured roots, traversal/symlink guards, bounded reads and preview-bound cleanup; Linux runtime validation remains pending.
5. **Docker, Nginx, cron, alerts, backups, terminal** — implemented with fixed command/argument actions, local signed backups, optional Telegram threshold notifications and a disabled-by-default step-up terminal. Linux runtime acceptance remains pending; alerting is Telegram-only, with no SSH failure counter/email/S3 integration.
6. **Installer, deployment and production hardening** — Ubuntu 22.04/24.04 install/update scripts, systemd service and Nginx/Certbot templates implemented. Validate on a clean supported Ubuntu host before production.
