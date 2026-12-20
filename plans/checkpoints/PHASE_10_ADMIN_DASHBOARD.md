# Phase 10 — ADMIN DASHBOARD

## 2026-12-20 VPS release check

Admin panel commit `8cecf96` built and deployed with the four HBN services. The login page returned 200; unauthenticated admin requirement and referral-summary API reads returned 401. Staff review, credit list and signed-in mobile-width checks remain pending on the live site.

## 2026-12-20 requirements and referral operations

Added a staff business-requirement queue with approve/reject and reason, and direct-credit aggregate counts in billing. Admin typecheck, lint and production build passed. Isolated backend integration covered browser-only admin review and public publication. Signed-in browser, mobile-width and live VPS checks for these new views remain pending.

## 2026-12-18 - Admin panel integration

Connected capabilities, profile review decisions, campaign moderation, staff/session controls, member access controls and deletion requests using the existing theme and authenticated request flow. Admin typecheck, lint, production build and isolated real-API browser integration passed. Responsive checks at 320, 390, 768 and 1280px passed. See admin-panel/API_INTEGRATION.md for coverage and execution.

## 2026-12-18 - Admin access APIs

Backend typecheck, lint, build, 38 unit tests and isolated integration passed. UI controls have not been connected.

Added capabilities, super-admin staff directory, member detail, session listing, transactional suspension/restoration and session revocation. Account transitions require a reason, protect super admins, preserve pending registration checks and invalidate existing sessions. See backend/ADMIN_API.md for the full route inventory. Staff provisioning remains the existing bootstrap process. Client wiring and production rollout are pending.

## 2026-12-17 - Member policies

Added browser-only super-admin review queues and audited decisions for business verification and pilot ads. Member deletion cleans up award and delivery data and removes private reasons. Admin UI integration remains open. See [policy contracts](../../backend/CLIENTS.md#member-policies-and-apis).

## 2026-12-17 - Shared API

A browser-only super-admin queue lists pending account deletion requests. The audited removal transaction also clears new preference, device, request and bookmark records. See [client contracts](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-14 - Navigation

The sticky toolbar, role-filtered page search, mobile drawer, desktop collapse and account controls preserve hash routes. Admin lint, typecheck and Webpack build passed. Chrome checks used simulated staff responses for mobile navigation, page search, desktop collapse and session checking.

## 2026-12-14 - Record management and session checks

Super admins can create pending members, publish and remove public posts and comments, open and remove retained reviews, add a staff review from an active member's details and manage their own ad drafts. Member details include effective plan access. Audited writes require replica-set transactions. See backend/CLIENTS.md for projections, the staff attribution flag and rating exclusions. Pending accounts require normal registration and verification. The full-page HBN loading screen covers initial and manual session checks and respects reduced motion.

Both projects passed typecheck, lint and builds (Next Webpack). All 35 backend unit tests and the isolated integration suite passed, including role, privacy, audit and registration paths. Headless Chrome with simulated API responses verified initial and manual checks, form and deletion requests, member layouts at 320, 390, 768 and 1280 px, and posts, reviews and drafts at 320 px without horizontal page overflow. Local checks passed for the new panel on 3003, API health and docs on 3000 and signed-out access rejection. No live accounts were changed. A signed-in round trip on the configured database and physical phone testing remain unverified. Account bootstrap and listing were skipped to avoid writing staff data or exposing account details.

## 2026-12-14 - Responsive network overview

The overview now adds messaging, public engagement, ratings, premium entitlements and ad draft metrics to the registration, status and business summaries. One browser-only staff request uses a shared 7/30/90-day UTC window. Membership reporting groups eligible subscriptions by normalized owner ID and counts one effective snapshot per active member. See the reporting contract in backend/CLIENTS.md.

Both projects passed typecheck, lint and builds (Next Webpack). All 35 backend unit tests and the isolated integration suite passed, including date ranges, report parity, overlapping subscriptions, staff exclusion and deletion. Browser layout checks with populated and empty synthetic data at 320, 390, 768, 1024 and 1280 CSS pixels found no page or card overflow. Local checks confirmed the new panel bundle on 3003, API health and docs on 3000, and 401 on signed-out staff requests. A signed-in browser session against the configured database and a physical phone were not tested.

## 2026-12-14 - Community and services pages

Added five responsive admin destinations and six guarded read APIs. Staff can inspect delivery and read totals, browse public posts with likes and expandable comments, track ratings and saved ad draft activity, and look up the current plan and entitlements of a member. Daily reports support 7, 30 and 90 days. No private message text, member-only post text, reviews, unpublished creative or ad destinations are exposed by these reporting pages. Existing audited case review is unchanged. See backend/CLIENTS.md for details.

Backend and admin typecheck, lint and builds passed (Next Webpack). All 35 backend tests and the isolated MongoDB integration suite passed, including staff projections, access checks and receipts. Replaced two competing local Next servers. Confirmed a single listener on 3003 with the five page markers, API health on 3000, CORS and 401 responses on all six new routes without credentials. Signed-in visual and device checks remain open. No real member records were changed.

## 2026-12-14 - Connected admin console on the original ports

The six navigation destinations use the shared API. Business search and verification tracking share status counts and cursor paging. Super admins have audited evidence access, confirmed decisions with reasons and an activity log. Member search now matches profile display names. The dashboard links to the directories and supports 7/30/90-day charts. The sign-in page only shows the saved-session notice when a session marker existed.

Backend typecheck, lint, build, 35 unit tests and isolated replica-set integration checks passed. The built admin panel served the new page code at localhost:3003 with localhost:3000/api/v1. Health and OpenAPI returned 200, the browser preflight returned 204, and anonymous calls to all five staff read endpoints returned 401. Browser review reached sign-in. Signed-in visual and phone tests remain open. No live deletions or report decisions were made. Verification remains read-only pending review policy.

2026-12-14 verification: backend typecheck, ESLint, Nest build, all 35 unit tests and the isolated replica-set HTTP/WebSocket integration run passed. Admin typecheck, lint and Webpack production build passed. Local preview returned 200 for the panel, API health and OpenAPI document and 401 for an anonymous overview request. Email delivery was simulated. No real account deletion, signed-in browser review, phone test or production rollout was performed.

## 2026-12-14 backend progress
Overview and deletion are wired alongside the paginated directory. Report cases and audit are available via API to super admins. Business profiles and verification tracking now use the business directory API. Report review and audit are available from the super-admin navigation. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress (connected console). **Started:** 2026-12-03. **Depends on:** shared Phase 02 identity and email delivery configuration.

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
- [x] Connect the six console pages to authorized live data with loading, error and empty states. Verification decisions remain outside the approved scope.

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
## 2026-12-19 commerce controls

Super-admin Billing & contact page edits the monthly price, annual discount, tax, refund days and official WhatsApp number through the versioned backend settings API. It lists payments and can process or recheck member refund requests. The backend audits the setting revision and records the refund actor on the payment order. Browser runtime review and live payment/refund verification remain open.
