# Phase 02 — AUTHENTICATION
**Status:** In progress. **Started:** 2026-12-03. **Depends on:** Phase 01 scaffold; Resend email delivery configuration and live integration tests remain to be verified.

## Objective
Deliver the approved scope for AUTHENTICATION. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Confirm scope: member email/password authentication; staff administration remains Phase 10.
- [x] Implement identity schemas, password hashing, email OTP, sessions, API routes and transport rules.
- [x] Restrict member sign-in to member-role accounts; keep staff sign-in on the separate admin endpoint. Add a guarded development-only demo member seed command that never overwrites an existing account.
- [x] Document token and email delivery decisions in `../backend/AUTHENTICATION.md`.
- [x] Update backend setup instructions.
- [x] Verify MongoDB Atlas connectivity and `super_admin` query/bootstrap via `dns-fallback.ts` and `npm run admin:list`.
- [ ] Verify running API readiness via `GET /api/v1/health`.
- [ ] Configure and verify `RESEND_API_KEY` and `EMAIL_FROM` in local environment for live OTP delivery.
- [ ] Review cookie behavior with the actual production web origin/domain.

## Files/modules
`backend/src/modules/identity/`, `backend/src/app.module.ts`, `backend/src/main.ts`, `backend/src/config/environment.ts`, `backend/src/config/dns-fallback.ts`, `.env.example`, `backend/README.md`, `test/modules/identity/auth.service.spec.ts`, `plans/backend/AUTHENTICATION.md`, status, changelog and this checkpoint.

## Data and API changes
Adds `users` and `auth_sessions` Mongoose collections and the auth routes documented in `../architecture/API_DOCUMENTATION.md`. `UserSchema` uses a non-unique `{ role: 1 }` index to allow multiple `super_admin` accounts. Session retention/cleanup and production index rollout still need an operational decision.

## Verification and completion criteria
- [x] Auth unit checks for password hashing, token signing, refresh-token storage, member/staff role boundaries, and admin sign-in; full backend Jest suite passes (4 suites, 28 tests).
- [x] Backend `typecheck`, `lint`, and `build` pass.
- [ ] MongoDB integration and route-level authorization checks.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [x] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
Resend credentials (`RESEND_API_KEY`) and sender (`EMAIL_FROM`) are not configured in the local environment, so live email verification and password reset emails cannot be sent yet. Browser cookie behavior under live HTTP requests and full MongoDB-backed route integration remain to be exercised.

2026-12-12: demo member seeded successfully in the configured Atlas `test` database. API login returned a member account, but a follow-up `/auth/me` check returned `Session is unavailable`; direct Atlas diagnostics then hit intermittent DNS `ECONNREFUSED`. Retest session verification when Atlas DNS/network is available.

## Next phase dependency
Next: configure Resend delivery, verify `GET /api/v1/health` and live auth routes against Atlas, then begin Phase 03 member profiles. This checkpoint remains incomplete until applicable criteria are evidenced.
