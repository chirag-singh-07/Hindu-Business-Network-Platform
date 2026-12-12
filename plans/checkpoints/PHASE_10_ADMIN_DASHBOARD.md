# Phase 10 — ADMIN DASHBOARD
**Status:** In progress (authentication foundation). **Started:** 2026-12-03. **Depends on:** shared Phase 02 identity and email delivery configuration.

## Objective
Deliver the approved scope for ADMIN DASHBOARD. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Implement browser-only staff login (`POST /api/v1/auth/admin/login`), admin-role guard, CSRF issuance, browser session refresh/logout, and `GET /api/v1/auth/admin/me` (email MFA OTP removed per owner request).
- [x] Build the modular shadcn/ui (`base-nova`, `stone`/`amber` theme) admin sign-in, password recovery/reset/change, session restoration, and console shell in `admin-panel/` with updated HBN logo (`public/hbn-logo.jpg`).
- [x] Expand the signed-in console into a responsive admin overview with staff/session controls, workspace navigation previews, and clear unavailable states for metrics, activity, and modules without APIs.
- [x] Refine phone and small-screen layouts across the shared shell and admin pages: touch-sized navigation controls, compact two-column summary cards, full-width filters, and stacked footer; preserve theme and keyboard focus visibility.
- [x] Add authenticated routes for member/business directory and detail layouts, verification, content reports, membership, reputation/badges, advertising, admin team, activity, privacy requests, notification templates, and settings. Navigation and UI filters work; unsupported data/actions stay explicitly unavailable.
- [x] Fix React Strict Mode session-check hang (`AdminAuthProvider`) and `ThemeHotkey` undefined-key `TypeError`.
- [x] Update `scripts/bootstrap-super-admin.ts` to support listing all super admins (`npm run admin:list`) and creating multiple `super_admin` accounts (`npm run admin:bootstrap`) with a 12–128 character bootstrap password requirement.
- [x] Provision initial super admin (`admin@gmail.com`) against MongoDB Atlas.
- [ ] Add route-level authorization/integration checks and visually inspect full browser flows against running backend + Resend.
- [ ] Implement admin permissions, audit log, moderation, verification, and operational modules.
- [ ] Connect admin APIs and replace preview/empty states with authorized, server-backed operational data.

## Files/modules
Backend: `src/modules/identity/` (`auth.controller.ts`, `auth.service.ts`, `admin-role.guard.ts`, `dto/auth.dto.ts`, `identity.module.ts`, `schemas/user.schema.ts`), `src/config/environment.ts`, `src/config/dns-fallback.ts`, `scripts/bootstrap-super-admin.ts`, `package.json`, `test/modules/identity/auth.service.spec.ts`.
Admin Panel: `app/` (`layout.tsx`, `page.tsx`, `[...segments]/page.tsx`, auth routes), `components/` (`admin-auth-provider.tsx`, `admin-console.tsx`, `admin-page-content.tsx`, `admin-page-route.tsx`, `brand-mark.tsx`, `mode-toggle.tsx`, `theme-provider.tsx`, `auth/*`, `ui/toggle-group.tsx`, `ui/*`), `lib/admin-auth.ts`, `public/hbn-logo.jpg`, `README.md`.

## Data and API changes
- `POST /api/v1/auth/admin/login` validates active `admin`/`super_admin` credentials directly and sets HttpOnly `hbn_refresh` + `hbn_csrf` cookies and `X-CSRF-Token` header (`POST /api/v1/auth/admin/verify` removed).
- `UserSchema` updated to non-unique `{ role: 1 }` index to allow multiple `super_admin` accounts (`npm run admin:bootstrap` automatically migrates legacy `role_1` unique index if found).

## Verification and completion criteria
- [x] Backend `typecheck`, `lint`, `build`, Jest unit checks (4/4), and `npm run admin:list` pass.
- [x] Admin Panel `typecheck` (`tsc --noEmit`) and `lint` (`eslint`) pass.
- [x] Full admin workspace update `typecheck`, `lint`, and optimized `next build --webpack` pass. Replaced Google Fonts with a local system font stack. The default Turbopack build in this worktree cannot resolve the temporary `node_modules` junction outside its filesystem root; a clean dependency install within the checkout is required to verify that invocation.
- [x] Re-run Admin Panel `typecheck`, `lint`, and optimized `next build --webpack` after the responsive polish in this session.
- [ ] End-to-end browser verification of live sign-in, session refresh, password change, and sign-out with running backend.
- [ ] Role/RBAC matrix, audit trails, and admin CRUD modules.
- [ ] Implement/approve the scoped data APIs and policies needed for operational member, business, verification, moderation, billing, admin-team, audit, and privacy-request pages.
- [x] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
Resend credentials are blank in local `backend/.env` (required for `/forgot-password` and `/reset-password` email codes). Live Chrome DevTools browser inspection could not run in this environment because remote debugging was inactive. Staff management, role CRUD, and audit views remain unimplemented.

## Next phase dependency
Next: run live browser verification of `admin-panel` against `backend`, provision additional client/developer `super_admin` accounts via `npm run admin:bootstrap` as needed, then build admin permissions, audit logging, and operational modules after Phase 03+ domain models arrive.
