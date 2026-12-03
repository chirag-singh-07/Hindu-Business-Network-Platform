# Phase 02 — AUTHENTICATION
**Status:** In progress. **Started:** 2026-12-03. **Depends on:** Phase 01 scaffold; cloud database reachability and email delivery configuration remain to be verified.

## Objective
Deliver the approved scope for AUTHENTICATION. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Confirm scope: member email/password authentication; staff administration remains Phase 10.
- [x] Implement identity schemas, password hashing, email OTP, sessions, API routes and transport rules.
- [x] Document token and email delivery decisions in `../backend/AUTHENTICATION.md`.
- [x] Update backend setup instructions.
- [ ] Verify the configured cloud MongoDB with `GET /api/v1/health`.
- [ ] Configure and verify the Resend API key and sender in local environment.
- [ ] Review cookie behavior with the actual production web origin/domain.

## Files/modules
`backend/src/modules/identity/`, `backend/src/app.module.ts`, `backend/src/main.ts`, `backend/src/config/environment.ts`, `.env.example`, backend `README.md`, `test/modules/identity/auth.service.spec.ts`, `plans/backend/AUTHENTICATION.md`, status, changelog and this checkpoint.

## Data and API changes
Adds `users` and `auth_sessions` Mongoose collections and the auth routes documented in `../architecture/API_DOCUMENTATION.md`. No existing data backfill is needed. Session retention/cleanup and production index rollout still need an operational decision.

## Verification and completion criteria
- [x] Auth unit checks for password hashing, token signing, and refresh-token storage.
- [ ] MongoDB integration and route-level authorization checks.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
The configured Atlas URI was detected as an SRV URI; both sandboxed and elevated read-only ping attempts returned `ECONNREFUSED`. Resend credentials and sender are not configured in the local environment. Build, lint, and two auth unit checks pass. Browser cookie behavior and MongoDB-backed integration remain unverified.

## Next phase dependency
Next: verify MongoDB readiness and Resend delivery, complete auth verification, then begin Phase 03 member profiles. This checkpoint remains incomplete until applicable criteria are evidenced.
