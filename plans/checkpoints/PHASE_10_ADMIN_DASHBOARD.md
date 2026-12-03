# Phase 10 — ADMIN DASHBOARD
**Status:** In progress (authentication foundation). **Started:** 2026-12-03. **Depends on:** shared Phase 02 identity and email delivery configuration.

## Objective
Deliver the approved scope for ADMIN DASHBOARD. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Confirm the first slice: secure, browser-only admin authentication with password plus email MFA.
- [x] Implement staff-only login, one-time MFA challenge, admin-role guard, browser session, and admin account endpoint.
- [x] Build the admin sign-in, MFA, recovery, and session restoration UI.
- [x] Add one-time super-admin bootstrap tooling; no public promotion route exists.
- [ ] Verify against reachable MongoDB and configured Resend credentials.
- [ ] Add route-level authorization/integration checks and visually inspect browser behavior.

## Files/modules
Backend `src/modules/identity/` admin challenge/role guard, auth controller/service, environment and bootstrap script; `admin-panel/app/page.tsx`, UI field/input components and local API configuration; API docs, admin PRD, status, changelog and this checkpoint.

## Data and API changes
Adds `admin_auth_challenges` with hashed opaque challenge IDs, keyed OTP hashes, expiry, attempt count, and one-time consumption. Adds admin login/verify/csrf/me routes. Adds a partial unique `users.role` index for the single super-admin bootstrap invariant. Apply and verify production indexes before deployment; challenge cleanup/retention remains open.

## Verification and completion criteria
- [ ] Unit/integration/authorization checks for changed behavior.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
No admin accounts are provisioned by default. The bootstrap script needs a reachable database and trusted environment credentials. Atlas ping currently returns `ECONNREFUSED`; Resend key/sender are blank. Browser cookie behavior has not been visually checked. Staff management and role CRUD remain unimplemented.

## Next phase dependency
Next: provision the initial super admin, verify the email MFA flow against MongoDB/Resend, then continue with admin permissions and management after member identity gates. This checkpoint remains incomplete until applicable criteria are evidenced.
