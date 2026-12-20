# Phase 02 — AUTHENTICATION

## 2026-12-20 fictional showcase accounts

Created ten owner-requested demo accounts using non-routable `example.com` email addresses and unique random passwords stored in an ignored owner-only text file. The separate guarded production import did not use the development-only seed. Each of the ten accounts signed in through the live API and returned its own member and business profile. Demo accounts are active without a real OTP or terms acceptance and must never be counted as genuine registrations. Temporary credential copies were removed from the VPS after verification.

## 2026-12-17 - Shared API

Added authenticated session listing and revocation of other sessions. No raw tokens are returned. See [client contracts](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-19 - Referral attribution

Registration accepts an optional direct referral code from an active member and stores attribution on the new/pending account. Only accounts made active through email verification count on the referrer's private dashboard. Invalid/inactive codes are rejected. Backend typecheck, lint and production build passed; automated tests and live email/database behavior were not run.

## 2026-12-14 backend progress
Added atomic verification and password reset consumption and scoped mobile refresh to members. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress. **Started:** 2026-12-03. **Depends on:** Phase 01 scaffold; Resend email delivery configuration and live integration tests remain to be verified.

## Objective
Deliver the approved scope for AUTHENTICATION. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Declare session references as Mongoose ObjectId schema paths and isolate member refresh and CSRF cookies from staff cookies. Require a matching account role on browser refresh.
- [x] Confirm scope: member email/password authentication; staff administration remains Phase 10.
- [x] Implement identity schemas, password hashing, email OTP, sessions, API routes and transport rules.
- [x] Restrict member sign-in to member-role accounts; keep staff sign-in on the separate admin endpoint. Add a guarded development-only demo member seed command that never overwrites an existing account.
- [x] Document token and email delivery decisions in `../backend/AUTHENTICATION.md`.
- [x] Extend registration with verified member details and server-recorded terms acceptance.
- [x] Create a browser session when the six-digit email code is verified, continuing signup into business onboarding.
- [x] Reverify backend typecheck, lint and production build after the registration/session changes (2026-12-13); no live email or database operations were run.
- [x] Update backend setup instructions.
- [x] Verify MongoDB Atlas connectivity and `super_admin` query/bootstrap via `dns-fallback.ts` and `npm run admin:list`.
- [x] Verify running API readiness via `GET /api/v1/health` (HTTP 200 on 2026-12-12 after the sender-format validation fix).
- [x] Configure `RESEND_API_KEY` and `EMAIL_FROM` in local environment; read-only Resend check accepts the key.
- [x] Verify the configured Resend sender domain with a read-only API request.
- [ ] Test live OTP delivery.
- [ ] Review cookie behavior with the actual production web origin/domain.

## Files/modules
`backend/src/modules/identity/`, `backend/src/app.module.ts`, `backend/src/main.ts`, `backend/src/config/environment.ts`, `backend/src/config/dns-fallback.ts`, `.env.example`, `backend/README.md`, `test/config/environment.spec.ts`, `test/modules/identity/auth.service.spec.ts`, `test/modules/identity/email-delivery.service.spec.ts`, `plans/backend/AUTHENTICATION.md`, status, changelog and this checkpoint.

## Data and API changes
Adds `users` and `auth_sessions` Mongoose collections and the auth routes documented in `../architecture/API_DOCUMENTATION.md`. `UserSchema` uses a non-unique `{ role: 1 }` index to allow multiple `super_admin` accounts. Session retention/cleanup and production index rollout still need an operational decision.

## Verification and completion criteria
- [x] Auth, environment, and email-template unit checks cover password hashing, token signing, refresh-token storage, member/staff role boundaries, admin sign-in, sender address validation, and branded messages; full backend Jest suite passes (6 suites, 35 tests).
- [x] Backend `typecheck`, `lint`, and `build` pass.
- [ ] MongoDB integration and route-level authorization checks.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [x] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

2026-12-12: fixed Nest startup validation for `EMAIL_FROM="Hindu Business Network <noreply@domain>"`; the display-name form and bare email form are accepted, malformed addresses and header newlines are rejected. Backend typecheck, lint, build, and Jest pass (6 suites, 35 tests).

## Known issues
Resend credentials are present and accepted. A read-only API check on 2026-12-12 returned HTTP 200 and confirmed the configured sender domain is `verified`; no email was sent, so delivery remains unverified. `EMAIL_FROM` now accepts either a bare email or a display-name sender. Browser cookie behavior under live HTTP requests and full MongoDB-backed route integration remain to be exercised.

2026-12-12: demo member seeded successfully in the configured Atlas `test` database. API login returned a member account, but a follow-up `/auth/me` check returned `Session is unavailable`; direct Atlas diagnostics then hit intermittent DNS `ECONNREFUSED`. Retest session verification when Atlas DNS/network is available.
2026-12-12: MongoDB connectivity recovered for the updated development connection to database `test`. Read-only counts found no staff accounts; the owner-authorized bootstrap created one active `super_admin` with a generated one-time password. The credential is intentionally omitted from tracked files. Resend sender-domain verification passed, but no delivery test was sent.

## Next phase dependency
Next: send controlled test codes, verify MongoDB-backed `/api/v1/health` and session continuity, then continue Phase 03 member profiles. This checkpoint remains incomplete until applicable criteria are evidenced.
