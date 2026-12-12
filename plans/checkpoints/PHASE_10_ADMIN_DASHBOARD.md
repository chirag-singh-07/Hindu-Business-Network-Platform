# Phase 10 — ADMIN DASHBOARD
**Status:** In progress (authentication foundation). **Started:** 2026-12-03. **Depends on:** shared Phase 02 identity and email delivery configuration.

## Objective
Deliver the approved scope for ADMIN DASHBOARD. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Implement browser-only staff login (`POST /api/v1/auth/admin/login`), admin-role guard, CSRF issuance, browser session refresh/logout, and `GET /api/v1/auth/admin/me` (email MFA OTP removed per owner request).
- [x] Build the modular shadcn/ui (`base-nova`, `stone`/`amber` theme) admin sign-in, password recovery/reset/change, session restoration, and console shell in `admin-panel/` with updated HBN logo (`public/hbn-logo.jpg`).
- [x] Polish the admin authentication shell and all auth cards for consistent HBN branding and responsive behavior without changing auth flow or security policy.
- [x] Apply the semantic HBN primary background to the left auth information panel with matching foreground and surface contrast tokens.
- [x] Expand the signed-in console into a responsive admin overview with staff/session controls, workspace navigation previews, and clear unavailable states for metrics, activity, and modules without APIs.
- [x] Replace the generic Members placeholder with a responsive shadcn directory workspace, summary/readiness cards, disabled search/export controls, and a clear no-data state. Do not connect member-scoped APIs or fabricate account records.
- [x] Fix React Strict Mode session-check hang (`AdminAuthProvider`) and `ThemeHotkey` undefined-key `TypeError`.
- [x] Update `scripts/bootstrap-super-admin.ts` to support listing all super admins (`npm run admin:list`) and creating multiple `super_admin` accounts (`npm run admin:bootstrap`) with a 12–128 character bootstrap password requirement.
- [x] Provision initial super admin (`admin@gmail.com`) against MongoDB Atlas.
- [x] On 2026-12-12, verify the updated development MongoDB `test` database had no staff account and bootstrap one active superadmin using a generated one-time password; credential is not recorded in repository files.
- [ ] Add route-level authorization/integration checks and visually inspect full browser flows against running backend + Resend.
- [ ] Implement admin permissions, audit log, moderation, verification, and operational modules.
- [ ] Connect admin APIs and replace preview/empty states with authorized, server-backed operational data.

## Files/modules
Backend: `src/modules/identity/` (`auth.controller.ts`, `auth.service.ts`, `admin-role.guard.ts`, `dto/auth.dto.ts`, `identity.module.ts`, `schemas/user.schema.ts`), `src/config/environment.ts`, `src/config/dns-fallback.ts`, `scripts/bootstrap-super-admin.ts`, `package.json`, `test/modules/identity/auth.service.spec.ts`.
Admin Panel: `app/` (`layout.tsx`, `page.tsx`, `login/page.tsx`, `verify/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`, `change-password/page.tsx`), `components/` (`admin-auth-provider.tsx`, `admin-console.tsx`, `admin/members-page.tsx`, `brand-mark.tsx`, `mode-toggle.tsx`, `theme-provider.tsx`, `auth/*`, `ui/table.tsx`, `ui/*`), `lib/admin-auth.ts`, `public/hbn-logo.jpg`, `README.md`.

## Data and API changes
- `POST /api/v1/auth/admin/login` validates active `admin`/`super_admin` credentials directly and sets HttpOnly `hbn_refresh` + `hbn_csrf` cookies and `X-CSRF-Token` header (`POST /api/v1/auth/admin/verify` removed).
- `UserSchema` updated to non-unique `{ role: 1 }` index to allow multiple `super_admin` accounts (`npm run admin:bootstrap` automatically migrates legacy `role_1` unique index if found).

## Verification and completion criteria
- [x] Backend `typecheck`, `lint`, `build`, Jest unit checks (4/4), and `npm run admin:list` pass.
- [x] Admin Panel `typecheck` (`tsc --noEmit`) and `lint` (`eslint`) pass.
- [x] Admin overview update typecheck, ESLint, and production build pass. The root layout uses a system font stack so production builds do not depend on Google Fonts network access.
- [x] Run Admin Panel typecheck, lint, and optimized `next build --webpack` after adding the Members workspace.
- [x] Run Admin Panel typecheck, lint, and optimized `next build --webpack` after the auth UI polish.
- [x] Run Admin Panel typecheck, lint, and optimized `next build --webpack` after applying the auth panel primary color.
- [ ] End-to-end browser verification of live sign-in, session refresh, password change, and sign-out with running backend.
- [ ] Role/RBAC matrix, audit trails, and admin CRUD modules.
- [x] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
The configured Resend key and sender domain passed a read-only API check on 2026-12-12, but no email delivery was tested. Live Chrome DevTools browser inspection could not run in this environment because remote debugging was inactive. Staff management, role CRUD, and audit views remain unimplemented.

## Next phase dependency
Next: run live browser verification of `admin-panel` against `backend`, provision additional client/developer `super_admin` accounts via `npm run admin:bootstrap` as needed, then build admin permissions, audit logging, and operational modules after Phase 03+ domain models arrive.
