# Phase 10 — ADMIN DASHBOARD

2026-12-14 verification: backend typecheck, ESLint, Nest build, all 35 unit tests and the isolated replica-set HTTP/WebSocket integration run passed. Admin typecheck, lint and Webpack production build passed. Local preview returned 200 for the panel, API health and OpenAPI document and 401 for an anonymous overview request. Email delivery was simulated. No real account deletion, signed-in browser review, phone test or production rollout was performed.

## 2026-12-14 backend progress
Overview and deletion are wired alongside the paginated directory. Report cases and audit are available via API to super admins. Remaining staff screens are pending. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress (authentication foundation). **Started:** 2026-12-03. **Depends on:** shared Phase 02 identity and email delivery configuration.

## Objective
Deliver the approved scope for ADMIN DASHBOARD. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Fix the session owner lookup after login and refresh. Keep admin cookies independent of member sign-in on the same host.
- [x] Implement browser-only staff login (`POST /api/v1/auth/admin/login`), admin-role guard, CSRF issuance, browser session refresh/logout, and `GET /api/v1/auth/admin/me` (email MFA OTP removed per owner request).
- [x] Build the modular shadcn/ui (`base-nova`, `stone`/`amber` theme) admin sign-in, password recovery/reset/change, session restoration, and console shell in `admin-panel/` with updated HBN logo (`public/hbn-logo.jpg`).
- [x] Expand the signed-in console into a responsive admin overview with staff/session controls, workspace navigation previews, and clear unavailable states for metrics, activity, and modules without APIs.
- [x] Add the browser-only, admin-role protected read-only `GET /api/v1/admin/members` API with bounded pagination, escaped name/email search, status filtering, status totals, and masked email/privacy-minimized projections.
- [x] Replace the Members placeholder with a responsive directory, status totals, loading/error/empty states, search, filtering, and pagination; keep account mutation controls disabled until audit and permission policies exist.
- [x] Refresh an expired admin access token through the browser session endpoint and retry the directory read once; do not loop on unauthorized responses.
- [x] Restore admin state after reload from the HttpOnly refresh cookie, and deduplicate refresh-token rotation across startup, protected-page retry, password-change, and sign-out flows.
- [x] Keep signed-in admin state on directory refresh failure, show a recovery message, and prevent delayed startup restore from overwriting newer auth actions.
- [x] Re-sync stale CSRF state once during session recovery; make Check session report success or return to sign-in with an expiry message when the refresh cookie is invalid.
- [x] Serialize refresh-token rotation across browser tabs and explain when a saved session cannot be restored during page startup.
- [x] Fix React Strict Mode session-check hang (`AdminAuthProvider`) and `ThemeHotkey` undefined-key `TypeError`.
- [x] Update `scripts/bootstrap-super-admin.ts` to support listing all super admins (`npm run admin:list`) and creating multiple `super_admin` accounts (`npm run admin:bootstrap`) with a 12–128 character bootstrap password requirement.
- [x] Provision initial super admin (`admin@gmail.com`) against MongoDB Atlas.
- [x] On 2026-12-12, verify the updated development MongoDB `test` database had no staff account and bootstrap one active superadmin using a generated one-time password; credential is not recorded in repository files.
- [ ] Add route-level authorization/integration checks and visually inspect full browser flows against running backend + Resend.
- [ ] Implement admin permissions, audit log, moderation, verification, and operational modules.
- [ ] Connect admin APIs and replace preview/empty states with authorized, server-backed operational data.

## Files/modules
Backend: `src/modules/identity/` (`auth.controller.ts`, `auth.service.ts`, `admin-role.guard.ts`, `dto/auth.dto.ts`, `identity.module.ts`, `schemas/user.schema.ts`), `src/config/environment.ts`, `src/config/dns-fallback.ts`, `scripts/bootstrap-super-admin.ts`, `package.json`, `test/modules/identity/auth.service.spec.ts`.
Backend: `src/modules/admin-members/` (admin controller/service, bounded query DTO and module), registered by `src/app.module.ts`.
Admin Panel: `components/admin-members-page.tsx` connected from `components/admin-console.tsx`; `lib/admin-auth.ts` supplies the API base and admin session utilities.

## Data and API changes
- `POST /api/v1/auth/admin/login` validates active `admin`/`super_admin` credentials directly and sets HttpOnly `hbn_refresh` + `hbn_csrf` cookies and `X-CSRF-Token` header (`POST /api/v1/auth/admin/verify` removed).
- `UserSchema` updated to non-unique `{ role: 1 }` index to allow multiple `super_admin` accounts (`npm run admin:bootstrap` automatically migrates legacy `role_1` unique index if found).
- `GET /api/v1/admin/members?page=&limit=&status=&q=` requires `X-Client-Type: browser`, `AuthGuard`, and `AdminRoleGuard`; it returns paginated member records with masked email and status totals. The response excludes contact addresses/phones, credentials, sessions, GSTIN and private business contacts.

## Verification and completion criteria
- [x] Exercise the compiled Nest authentication routes and Members guard with a shared cookie jar and synthetic records. Two refreshes succeeded, prior access tokens failed and admin logout preserved the member session. Live database and browser checks remain open.
- [x] Backend `typecheck`, `lint`, `build`, Jest unit checks (4/4), and `npm run admin:list` pass.
- [x] Admin Panel `typecheck` (`tsc --noEmit`) and `lint` (`eslint`) pass.
- [x] Backend typecheck, lint, and build plus Admin Panel typecheck, lint, and build pass after adding the member directory.
- [x] Admin Panel typecheck, lint, and production build pass after adding automatic member-directory session recovery.
- [x] Admin overview update typecheck, ESLint, and production build pass. The root layout uses a system font stack so production builds do not depend on Google Fonts network access.
- [ ] End-to-end browser verification of live sign-in, session refresh, password change, and sign-out with running backend.
- [ ] Role/RBAC matrix, audit trails, and admin CRUD modules.
- [x] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
The configured Resend key and sender domain passed a read-only API check on 2026-12-12, but no email delivery was tested. Live Chrome DevTools browser inspection could not run in this environment because remote debugging was inactive. Staff management, role CRUD, and audit views remain unimplemented.
Member deletion is limited to super admins and audited. Suspension, role changes and verification are deferred.

## Next phase dependency
Next: run live browser verification of `admin-panel` against `backend`, provision additional client/developer `super_admin` accounts via `npm run admin:bootstrap` as needed, then build admin permissions, audit logging, and operational modules after Phase 03+ domain models arrive.
