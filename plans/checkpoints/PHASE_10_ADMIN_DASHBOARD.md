# Phase 10 — ADMIN DASHBOARD
**Status:** In progress (authentication foundation, live read-only overview, member directory, and super-admin deletion slice). **Started:** 2026-12-03. **Depends on:** shared Phase 02 identity and email delivery configuration.

## Objective
Deliver the approved scope for ADMIN DASHBOARD. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Implement browser-only staff login (`POST /api/v1/auth/admin/login`), admin-role guard, CSRF issuance, browser session refresh/logout, and `GET /api/v1/auth/admin/me` (email MFA OTP removed per owner request).
- [x] Build the modular shadcn/ui (`base-nova`, `stone`/`amber` theme) admin sign-in, password recovery/reset/change, session restoration, and console shell in `admin-panel/` with updated HBN logo (`public/hbn-logo.jpg`).
- [x] Polish the admin authentication shell and all auth cards for consistent HBN branding and responsive behavior without changing auth flow or security policy.
- [x] Apply the semantic HBN primary background to the left auth information panel with matching foreground and surface contrast tokens.
- [x] Expand the signed-in console into a responsive admin overview with staff/session controls, workspace navigation, and data-driven metric/chart modules.
- [x] Add staff-only `/api/v1/admin/overview` and `/api/v1/admin/members` APIs with bounded date windows, pagination, safe projections, masked email, status filters, and search.
- [x] Add super-admin-only member deletion with session revocation, PII/content redaction, profile/connection cleanup, subscription cancellation, and a privacy-safe audit entry in one MongoDB transaction.
- [x] Replace the Members preview with a live responsive directory, search/status filters, cursor pagination, loading/error/empty/success states, and role-aware deletion action.
- [x] Add live dashboard cards, member registrations line graph, member-status diagram, period selector, refresh/error/empty states, and responsive quick navigation.
- [x] Fix React Strict Mode session-check hang (`AdminAuthProvider`) and `ThemeHotkey` undefined-key `TypeError`.
- [x] Update `scripts/bootstrap-super-admin.ts` to support listing all super admins (`npm run admin:list`) and creating multiple `super_admin` accounts (`npm run admin:bootstrap`) with a 12–128 character bootstrap password requirement.
- [x] Provision initial super admin (`admin@gmail.com`) against MongoDB Atlas.
- [x] On 2026-12-12, verify the updated development MongoDB `test` database had no staff account and bootstrap one active superadmin using a generated one-time password; credential is not recorded in repository files.
- [ ] Add route-level authorization/integration checks and visually inspect full browser flows against running backend + Resend.
- [ ] Implement admin permissions, moderation, verification, and remaining operational modules.
- [ ] Add role/RBAC matrix and route-level authorization/integration checks for the new endpoints.

## Files/modules
Backend: `src/modules/admin/` (controller, service, DTOs, super-admin guard, audit schema), `src/modules/identity/schemas/user.schema.ts`, and `src/app.module.ts`.
Admin Panel: `components/admin/admin-overview.tsx`, `components/admin/members-page.tsx`, `components/admin-console.tsx`, `lib/admin-auth.ts`, and `README.md`.

## Data and API changes
- `POST /api/v1/auth/admin/login` validates active `admin`/`super_admin` credentials directly and sets HttpOnly `hbn_refresh` + `hbn_csrf` cookies and `X-CSRF-Token` header (`POST /api/v1/auth/admin/verify` removed).
- `UserSchema` updated to non-unique `{ role: 1 }` index to allow multiple `super_admin` accounts (`npm run admin:bootstrap` automatically migrates legacy `role_1` unique index if found).
- `GET /api/v1/admin/overview?days=7|30|90` reports member/account and business totals and daily UTC signup counts.
- `GET /api/v1/admin/members?search=&status=&cursor=&limit=` returns masked email, display name, account status, join date, and whether a business profile exists. No contact or tax fields are projected.
- `DELETE /api/v1/admin/members/:memberId` requires `super_admin`; anonymizes the account, removes sessions and profiles/connections/reactions, redacts authored content, cancels active subscription snapshots, and records actor/target IDs without personal data. MongoDB transactions require a replica set.

## Verification and completion criteria
- [x] Backend `typecheck`, `lint`, `build`, Jest unit checks (4/4), and `npm run admin:list` pass.
- [x] Admin Panel `typecheck` (`tsc --noEmit`) and `lint` (`eslint`) pass.
- [x] Earlier auth/console UI updates passed typecheck, ESLint, and production build; this live-operations slice is being rechecked below.
- [x] Run Admin Panel typecheck, lint, and optimized `next build --webpack` after adding the Members workspace.
- [x] Run Admin Panel typecheck, lint, and optimized `next build --webpack` after the auth UI polish.
- [x] Run Admin Panel typecheck, lint, and optimized `next build --webpack` after applying the auth panel primary color.
- [x] Backend typecheck, lint, and build pass after the live-operations slice.
- [x] Admin Panel typecheck, lint, and optimized `next build --webpack` pass after the live-operations slice.
- [ ] End-to-end browser verification of live sign-in, session refresh, password change, and sign-out with running backend.
- [ ] Role/RBAC matrix, audit trails, and admin CRUD modules.
- [x] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
The configured Resend key and sender domain passed a read-only API check on 2026-12-12, but no email delivery was tested. Live Chrome DevTools browser inspection could not run in this environment because remote debugging was inactive. Staff management, role CRUD, and the audit viewer remain unimplemented. Member deletion has not been exercised against a live database; MongoDB transaction behavior depends on a replica-set connection.

## Next phase dependency
Next: verify the new staff routes and deletion transaction in a controlled replica-set environment, add role/authorization integration coverage, then build the audit viewer and moderation/verification modules.
