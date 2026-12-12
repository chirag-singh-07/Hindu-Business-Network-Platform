# Current Status and AI Handoff
**As of:** 2026-12-12 | **Phase:** Phase 03 member/business profiles and Phase 04/05/06 backend slices in progress; Phase 02 auth and Phase 10 admin-auth foundation implemented.

## AI coder delivery workflow
- All AI coders must work directly on `main`, commit there after updating handoff docs and running relevant checks, then push to `origin/main`. Do not create routine task branches or PRs; never force-push or bypass branch protection. See `AGENTS.md` for the canonical rule.

## Member website foundation
- Responsive follow-up: tightened the mobile header, hero typography and actions, and member-space card at narrow widths; phone actions stack below 420px and card rows preserve readable text widths. Typecheck, lint, and production build pass; exact phone/tablet viewport checks remain pending because the in-app browser could not apply a viewport override.
- Phase 12 member website is set up under `member-website/` with Next.js 16, React 19, TypeScript, Tailwind v4, shadcn `base-nova` Base UI, white/orange theme, responsive home/about/how-it-works/membership content, legal centre and five policy drafts, and sign-in/registration/verification/recovery UI. The home page includes an announcement strip, animated community ticker, local community photo, values, getting-started path, membership overview, and FAQs with reduced-motion-aware motion and hover interactions. Development port is 3005 because 3004 was occupied during preview.
- Auth forms remain UI-only and clearly marked as a preview. For the home-page update, `member-website` typecheck, scoped lint, and Webpack production build pass. Registry access previously prevented `npm ci`; an ignored local junction to the compatible admin package tree is being used for local checks/preview. The dev server prints ready on port 3005, but shell HTTP requests timed out; an existing dev process on port 3004 was left untouched. See the Phase 12 checkpoint for exact evidence and next actions.

## Completed
- Phase 00 repository/logo audit and initial planning baseline.
- Root `README.md`, `AGENTS.md`, and `CLAUDE.md` for consistent multi-agent handoff across coding assistants.
- Public Next.js landing website (`website/`) with HBN branding, responsive sections, GSAP scroll reveals, reduced-motion handling, legal draft pages, Purpose/How it Works/What’s Planned/Membership pages, metadata, and security headers.
- Backend NestJS/MongoDB scaffold (`backend/`): configuration validation (`emptyToUndefined` preprocessing for optional/defaulted env vars), development loopback-DNS SRV fallback (`src/config/dns-fallback.ts`), security defaults, Mongoose connection, and MongoDB readiness route (`GET /api/v1/health`).
- Implemented Phase 02 member email/password authentication: registration, verification and recovery codes, scrypt password hashing, signed HS256 access tokens, rotating refresh sessions, browser cookie/CSRF transport, and API contracts.
- Implemented the initial Phase 03 backend profile slice: authenticated member/business self-profile create/read/update APIs, visibility-filtered peer profile reads, Mongoose schemas, validated DTOs, and API/database/feature documentation. Backend `npm run typecheck`, `npm run lint`, and `npm run build` pass. Resend delivery is not required for this profile slice.
- Hardened Phase 03 peer profile reads so only existing active member accounts can be seen, and added focused service tests for inactive-owner hiding and profile projections. Backend typecheck, lint, build, and Jest pass (2 suites, 7 tests); see `plans/checkpoints/PHASE_03_MEMBER_PROFILES.md`.
- Hardened Phase 04 social feed cursor parsing and added tests covering malformed cursor failures, keyset ordering, post owner boundaries, and public visibility. Backend typecheck, lint, build, and Jest pass (3 suites, 17 tests); media/moderation policy and MongoDB runtime remain unresolved.
- Implemented the initial Phase 04 text-feed backend slice: public/member feeds, text post CRUD, comments, likes, cursor pagination, member-role authorization, soft deletion, and explicit post/comment/reaction schemas. Backend typecheck, lint, and build pass; media, moderation/reporting, and clients remain deferred.
- Fixed member module dependency wiring: `MembersModule` imports `IdentityModule` to resolve `AuthGuard`'s `AuthService` dependency. Added a Windows-safe TypeScript dev watcher for `start:dev`/`start:debug`, avoiding Nest CLI's fatal `taskkill` when the prior app PID has already exited; a source rebuild kept the watcher alive. Fixed explicit Date metadata for social post/comment soft-delete fields that otherwise crashed Nest startup. Backend production build passes. A read-only MongoDB ping returned `ECONNREFUSED`, so HTTP readiness remains dependent on database access.
- Started Phase 05 with a member-only connection lifecycle API: request, incoming/outgoing request lists, accept, reject, withdraw, accepted-connection list, and remove. Connections use a unique canonical member pair, token-derived authorization, active target member/profile visibility checks, bounded cursor pagination, and response DTOs without contact/profile fields. Backend typecheck, lint, and build pass. Directory/search, recommendations, blocking/reporting, history retention, notifications, and clients remain deferred; tests and live database behavior are unverified.
- Started Phase 06 with versioned membership-plan and subscription schemas, a public read-only catalog with a Free baseline, member effective-tier endpoint, and server-side entitlement evaluation based on active, in-period subscription snapshots. No pricing, payment, or grant policy was invented. Backend typecheck, lint, and build pass; tests and live writes were not run.
- Fixed member module dependency wiring: `MembersModule` imports `IdentityModule` to resolve `AuthGuard`'s `AuthService` dependency. Typecheck, lint, and build pass after the fix; dev watch compilation reports zero errors. A read-only MongoDB ping returned `ECONNREFUSED`, so HTTP readiness and full Nest startup/DI resolution could not be confirmed until the database is reachable.
- Updated Phase 10 admin authentication slice:
  - Direct staff-only password login (`POST /api/v1/auth/admin/login`) for active `admin` and `super_admin` roles (email OTP/MFA step removed per owner decision; `POST /api/v1/auth/admin/verify` removed).
  - Role-protected admin identity route (`GET /api/v1/auth/admin/me`), CSRF issuance (`GET /api/v1/auth/admin/csrf`), refresh rotation, logout, and password reset/change support.
  - Multi-super-admin support: removed the single-super-admin partial unique index from `UserSchema` (`backend/src/modules/identity/schemas/user.schema.ts`), updated `scripts/bootstrap-super-admin.ts` to list all `super_admin` accounts (`npm run admin:list`) and create additional `super_admin` accounts (`npm run admin:bootstrap`) with a 12–128 character bootstrap password, and verified Atlas connectivity + creation of initial super admin `admin@gmail.com`.
- Updated `admin-panel/` (`http://localhost:3003`):
  - Replaced `admin-panel/public/hbn-logo.jpg` with the updated circular HBN emblem and added `BrandMark` and `ModeToggle` (light/dark/system).
  - Fixed the React Strict Mode infinite `"Checking your session…"` loading bug in `AdminAuthProvider` using per-effect `AbortController` + 4.5s timeout.
  - Fixed `ThemeHotkey` `TypeError` when `event.key` is `undefined` during autofill/synthetic events.
  - Built dedicated working routes (`/`, `/login`, `/forgot-password`, `/reset-password`, `/change-password`, and `/verify` redirect) using shadcn/ui (`base-nova`, `stone`/`amber` theme preset `bJMTbSeu`): `Card`, `Badge`, `Avatar`, `Alert`, `FieldGroup`/`Field`, `InputGroup`, `InputOTP`, `DropdownMenu`, `Skeleton`, `Spinner`, `Separator`, and `Button`.
  - Removed nested `.git` from `admin-panel/` so it is tracked directly in the root Git repository.

## Remaining
- Configure `RESEND_API_KEY` and verified `EMAIL_FROM` in local `backend/.env` and verify live email-dependent flows (`/auth/register`, `/auth/verify-email`, `/auth/password/forgot`, `/auth/password/reset`).
- Run `GET /api/v1/health` and live login/refresh/logout/change-password integration checks against the running backend and MongoDB Atlas.
- Review production cookie domain/topology and session-retention policies.
- Complete Phase 03 privacy/authorization review and business-verification policy; Phase 04 media/moderation/client scope; Phase 05 directory/search and connection policies; and Phase 06 payment-provider, commercial, and grant-audit decisions before their write flows. Then continue chat, reviews, ads, admin management, member website integration, and Flutter mobile work.

## Files changed
- Root: `AGENTS.md`, `CLAUDE.md`, `README.md`, `plans/` (`CURRENT_STATUS.md`, `CHANGELOG.md`, `checkpoints/PHASE_02_AUTHENTICATION.md`, `checkpoints/PHASE_10_ADMIN_DASHBOARD.md`, `backend/AUTHENTICATION.md`, `architecture/API_DOCUMENTATION.md`, `admin/ADMIN_PANEL_PRD.md`).
- Backend (`backend/`): `package.json`, `.env.example`, `README.md`, `scripts/bootstrap-super-admin.ts`, `src/main.ts`, `src/config/environment.ts`, `src/config/dns-fallback.ts`, `src/modules/identity/` (`auth.controller.ts`, `auth.service.ts`, `dto/auth.dto.ts`, `identity.module.ts`, `schemas/user.schema.ts`), `test/modules/identity/auth.service.spec.ts`.
- Phase 05 (`backend/src/modules/connections/`, `plans/features/CONNECTIONS.md`, `plans/architecture/ADR-003-CONNECTIONS-LIFECYCLE.md`).
- Phase 06 (`backend/src/modules/membership/`, `plans/features/MEMBERSHIP.md`, `plans/architecture/ADR-004-MEMBERSHIP-ENTITLEMENTS.md`).
- Admin Panel (`admin-panel/`): `README.md`, `public/hbn-logo.jpg`, `lib/admin-auth.ts`, `app/` (`layout.tsx`, `page.tsx`, `login/page.tsx`, `verify/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`, `change-password/page.tsx`), `components/` (`admin-auth-provider.tsx`, `admin-console.tsx`, `brand-mark.tsx`, `mode-toggle.tsx`, `theme-provider.tsx`, `auth/*`, `ui/*`).

## Known issues
- Resend API key (`RESEND_API_KEY`) and verified sender (`EMAIL_FROM`) are not yet populated in local `backend/.env`; member email verification and password-reset email delivery remain unverified until configured.
- On Windows setups where Node's `dns.getServers()` returns `127.0.0.1`, `mongodb+srv://` lookups fail without a DNS fallback; `src/config/dns-fallback.ts` handles this in non-production environments.
- Live headless browser verification via Chrome DevTools could not connect on this machine because Chrome remote debugging was not active; `admin-panel` `typecheck` (`tsc --noEmit`) and `lint` (`eslint`) pass, and `backend` `typecheck`, `lint`, `build`, `jest` (4/4 tests), and `npm run admin:list` pass.
- Flutter SDK health is unknown; Flutter app is planned for Phase 11.

## Exact next task
Complete exact phone/tablet viewport review of the member homepage, then connect its auth screens to the backend using the documented browser cookie/CSRF flow before adding protected member routes. Restore MongoDB connectivity and verify `/api/v1/health`; review Phase 03 profile privacy, Phase 04 feed authorization/media/moderation scope, Phase 05 connection transitions/search policy, and Phase 06 entitlement edge cases. Finalize billing policy before any checkout/subscription writes or manual grants; do not block API work on Resend.

## Handoff
Read `AGENTS.md`, this file, `ROADMAP.md`, `RISKS_AND_DECISIONS.md`, `architecture/ADR-001-BACKEND-STACK.md`, and the relevant checkpoint. Preserve MongoDB/Mongoose and Flutter/Dart as active decisions, and preserve the `admin-panel/` shadcn `base-nova` preset (`bJMTbSeu`). Update status, checkpoint, and changelog each session.
