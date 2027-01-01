# 2026-12-30 — Membership member website release

Deployed the existing member membership screens, active paid badge API, and
admin provider-readiness controls from `246a78c` on the HBN VPS. Backend,
landing, member and admin production builds and HBN service health passed.
Public member membership, admin login, landing and API routes returned 200.
Checkout remains disabled pending Razorpay test webhook acceptance; signed-in
payment testing remains open.

# 2026-12-30 — Membership purchase and badge UI

Added server-derived active Premium badges to own and peer profiles. Refined
member web and Flutter plan, exact-order review, checkout, payment result,
payment history, and refund screens. Admin settings now show provider readiness
before enabling checkout. Added focused membership and Flutter widget tests.
Live checkout stays disabled pending the deferred Razorpay test webhook and
end-to-end acceptance.

# 2026-12-30 — City event reports and reminders

Added a staff-only city group activity report and a one-time, in-app event
reminder for registered attendees. Member web and Flutter inboxes display it
and lead to City groups. Added focused tests and an isolated HTTP acceptance
covering count projection, reminder timing and duplicate prevention. No
external push or email is sent. Deployed as `6ea3e0e`; all four HBN services
were active and public API, landing, member and admin checks returned 200.
Checkout remained disabled.

# 2026-12-30 — Live HBN networking release

Built and deployed the backend, landing, member and admin release at `9b5a21e`
using the HBN-only VPS updater. Created the new production indexes and passed
public health/page checks plus signed-in read-only demo member checks for leads,
networking, groups, learning and notices. No production test activity was
created. Prepared a private Razorpay Test Mode webhook secret; its dashboard
configuration and provider activation remain deferred by the owner.

# 2026-12-30 — HBN VPS Razorpay test key configuration

Installed the owner-supplied test key pair in HBN's private VPS backend
environment after a mode-0600 backup. Restarted only the HBN API and verified
API health, HBN web endpoints, panel access and disabled checkout. No frontend
bundle, webhook setting or unrelated site was changed; no secrets were added
to Git.

# 2026-12-29 — Razorpay test configuration guidance

Configured the ignored local backend environment with the owner's Razorpay
test key pair and selected the provider. Clarified server-only secrets and the
existing dynamic publishable-key flow for web and Flutter clients. Checkout
still needs a matching webhook secret and live server configuration; no secrets
were committed.

# 2026-12-29 — Member website blue visual refresh

Matched the member website to the mobile app's approved blue/navy direction
with semantic light/dark tokens, a theme switch, glass treatment for the member
shell, and refined navigation, notification, profile, composer and session
screens. Preserved existing API and session behavior. Verification is recorded
in Phase 12.

# 2026-12-29 — Mobile session-loading screen

Replaced the three-dot session loader with a lightweight animated halo around
the existing HBN logo, updated the loading copy to “Opening your HBN space…”,
and refined the paused state. The logo is visible from the first frame; reduced
motion makes the halo static. No artificial wait or authentication/API change
was added. Updated compact and motion tests; verification is in Phase 11.

# 2026-12-29 — Mobile visual system and notifications

Approved the read-only mobile UI audit and blue/glass design. Refined shared
light/dark theme roles, typography, card treatment, nav glass and tab feedback.
Auth layouts now animate their background during system theme changes.
Redesigned the existing notification inbox with unread emphasis, All/Unread
filtering, relative times, an alert preview and a preference error state.
Backend and notification delivery contracts are unchanged. The original HBN
alert sound could not be saved locally, so it is not included in the app.
Verification is recorded in the Phase 11 checkpoint.

# 2026-12-28 — Flutter dashboard and navigation

Added a member dashboard with authenticated activity summaries, labeled charts,
upcoming registered events, refresh/error states and shortcuts to the existing
features. The bottom bar now opens Dashboard, Feed, New post, Chats and Profile;
member search and settings remain one tap away from the dashboard. Removed the
profile header settings action. Added two clearly labeled sample-data previews
and dashboard/navigation widget coverage. No backend endpoints or models changed.
Flutter verification results are in the Phase 11 checkpoint.

# 2026-12-28 — Networking isolated acceptance

Added a disposable replica-set HTTP check for connected-member leads,
participant-only meeting/deal decisions and private totals, event capacity
and cancellation notices, and staff-reviewed learning credits. Backend
typecheck, lint, build, all 79 unit tests and the focused integration check
passed. Live browser and device acceptance remains open.

# 2026-12-28 — Service notices and event invitations

Added durable in-app notices for event cancellations and staff learning
decisions, shown in member web and Flutter inboxes. Event cards now share a
public registration link through WhatsApp. Backend typecheck, lint, build and
79 Jest tests passed; member web typecheck, lint and production build passed;
Flutter analysis, 71 tests and Android debug build passed. No external push or
email is sent.

# 2026-12-28 — Learning credits and event cancellation visibility

Added member course submissions, staff review/reversal and approved-only
internal learning totals across backend, member web, mobile and admin. Event
registrations now retain cancelled event details in member web/mobile views.
Backend typecheck, lint, build and 77 Jest tests; member website and admin
typecheck, lint and builds; Flutter analysis, 69 tests and Android debug build
passed. Live acceptance and push delivery remain open.

# 2026-12-28 — City groups, public event discovery and registration

Added open city-group and event storage, shareable public landing pages, member web and Flutter join/RSVP screens, and admin publishing/check-in controls. Visitor registration uses a free verified account, with the event link carried through sign-in, registration and verification. Event capacity is reserved in a MongoDB transaction. Backend typecheck/lint/build and 72 tests, landing/member/admin builds, Flutter analysis and 67 tests, and Android debug build passed. Signed-in live acceptance remains.

# 2026-12-28 — One-to-one and closed-business activity

Added private meeting and deal records, mutual confirmation, reversal handling, member web/Flutter screens and staff review flags. Confirmed seller amounts are private to the two participants and staff; these records do not affect payments or signup referral credits.

# 2026-12-28 — Initial business-lead referrals

Added a member-to-member business-lead collection and protected API, mobile and member-web send/track screens, personal counts and inbox alerts, and a staff read/flag view. Lead progression is self-reported and separate from paid signup referral rewards.

# 2026-12-21 — Flutter profile pictures and search

Connected Flutter profile, feed author, profile tab and member search pictures to the protected business-logo API. Kept a device-local photo as the owner's override, added bounded image caching, and improved the member search layout and states. Dart analysis, 56 tests and the Android debug build passed.

# 2026-12-20 — Full peer profiles

Reused the My profile design for other members with privacy-filtered details, business pictures, live counts, posts and reviews. Explore, followers and connections open the full view. Added protected peer picture and statistics APIs plus privacy tests. Deployed `6d8ba9f`; live peer reads succeeded, private contacts stayed hidden, anonymous picture access returned 401 and existing site URLs returned 200.

# 2026-12-20 — Member profile page

Added a responsive My profile view with business picture, live community counts, post grid, About and Edit tabs. Added an authenticated owner-only business-picture endpoint and a focused owner lookup test. Original personal and business edit forms remain available in Edit. Deployed `ee8e613`; signed-in private picture read returned WebP, anonymous read returned 401, and the four existing site URLs returned 200.

# 2026-12-20 — Business logo upload compatibility

Fixed a valid JPEG photo named `.png` being rejected during business setup. The backend now validates the actual image bytes and decoder format instead of requiring the browser MIME label to match the filename, then saves a resized metadata-free WebP. Added tests for mislabeled JPEG, valid PNG/WebP and unsupported bytes. Backend typecheck, lint, build and 47 tests passed. Deployed `d3b5512` on the VPS; runtime normalization and HBN site health checks passed. The member's own retry remains unverified.

# 2026-12-20 — Fictional member feed fixtures

Added a guarded, repeatable API-based demo-feed import and used it to publish twenty member-only image posts from the ten fictional members, with twenty marked comments and forty idempotent likes. Backend image validation converted the generated PNG cards to private WebP. Live database and API checks confirmed 20 posts, 20 image files, 20 comments, 40 reactions, ten authors, two ten-post feed pages and zero public demo posts. A read-only rerun found all 20 markers without changing content.

# 2026-12-20 — Guarded fictional member import

Added a production-specific, one-time import for ten visibly labeled fictional Free members with member and business profiles and generated private demo logos. It requires an explicit flag and a separate owner-only credential file, rejects existing addresses and writes the ten accounts transactionally. Deployed `5175920` and imported all ten on the VPS. Database counts and all ten live sign-in, member-profile and business-profile reads passed. No paid access or verification badge was granted. Temporary VPS credential copies were removed; the local ignored text file remains owner-only.

# 2026-12-20 — VPS release of requirements and commerce code

Deployed commit `8cecf96` to the four HBN VPS services with the existing release script. Backend, landing, member and admin production builds and production index creation passed; the release switched to `/srv/hbn/releases/8cecf96-RCmL1Jex`. Public requirements, catalog and site checks passed; protected requirement/payment/admin endpoints rejected anonymous access. Checkout remains disabled because Razorpay server settings are absent. No live merchant payment or signed-in workflow was exercised. The existing panel remained reachable and the listening socket count was unchanged.

# 2026-12-20 — Business exchange, commerce confirmation and referral credit

Added moderated business requirements with private member responses across the backend, landing site, member website, admin panel and Flutter app. Added signed Razorpay checkout confirmation and raw-body webhook reconciliation, native mobile checkout, and ₹100 direct referral credit toward a later renewal after the source refund window. Admin billing shows aggregate and paged credit records. Updated API, feature and deployment notes. Backend typecheck, lint, build, 43 unit tests, focused commerce integration and one full isolated MongoDB integration run passed; later full Windows harness reruns had an intermittent native crash. Admin/member/landing typecheck, lint and production builds passed. Flutter analysis, all 51 tests and Android debug build passed. Checkout remains disabled until merchant credentials, test payment/webhook, invoice/legal details and production indexes are verified.

# 2026-12-19 — VPS management panel Phases 5 and 6

- Added Docker, Nginx reverse-proxy/certificate, cron, APT preview/upgrade, Telegram threshold alerts, local signed/scheduled backups and optional web terminal to `vps-panel/`.
- Added Ubuntu LTS install/update scripts, systemd/Nginx deployment templates and production/recovery instructions.
- Verification: panel typecheck/lint passed, 10 tests passed (one symlink test skipped on Windows), build passed with lazy Monaco chunk warning, audit found 0 vulnerabilities. Linux VPS validation remains outstanding.

# 2026-12-19 - Direct member referrals

- Added direct referral signup attribution, referral code storage, the member referral dashboard, optional referral-code capture during registration, and private aggregate verified-signup counts. Referral rewards remain deferred pending payment verification and approved terms.

# Changelog

## 2026-12-28 — BNI-inspired mobile networking phase 1

Connected Flutter to existing connection, review, notification and advanced member-directory endpoints. Added public-business QR/link sharing and a visibility-scoped `publicBusinessId` projection. Added UI action tests and a backend public-link privacy test. Backend typecheck, lint, build and 54 tests passed; Flutter analysis, 63 tests and Android debug build passed. Live member/device acceptance remains.

## 2026-12-28 — Mobile blue and white theme

Changed Flutter's shared light and dark palettes to blue/white and navy/blue, retinted onboarding illustrations, animated the supplied logo's entrance and added a three-dot session loader. Motion respects the device's reduced-motion setting. Added loader widget tests. Flutter analysis, 58 tests and Android debug build passed; phone and iOS visual checks remain.

## 2026-12-20 — VPS panel shared-host deployment

Added a dedicated installer for an existing VPS that avoids system Node replacement, shared package upgrades and firewall edits; added a private bootstrap-token helper. Corrected systemd client asset lookup and service-user read access, selected the isolated Node 24 for builds and runtime, added health-checked update rollback, and locked the Linux x64 native packages needed by TypeScript, Vite, Tailwind and Lightning CSS. Deployed the panel to its HTTPS subdomain with separate account/config/data paths. Enabled local network-interface discovery for metrics; eight samples were recorded. The VPS updater passed its full build, tests and release switch; an earlier failed switch rolled back successfully. Public health, access-control and existing HBN site checks pass. First-admin enrollment and live protected-action/recovery checks remain pending.

## 2026-12-19 — VPS management panel Phases 3 and 4

Added a bounded PM2/Docker/systemd/Nginx/file-log viewer with search, severity filtering, pause/resume, auto-scroll, download and WebSocket tail. Added configured-root storage usage, largest-file summaries, guarded browsing, uploads/downloads, rename/delete, folder creation, Monaco text editing and preview-bound cleanup options. File actions use one-use step-up approvals and password verification; destructive actions require TOTP. Limits cover roots, symlinks, traversal, item counts and file sizes. Typecheck, lint, production build, 10 tests (one Windows-skipped symlink case) and dependency audit (zero vulnerabilities) pass. Linux runtime checks remain pending.

## 2026-12-19 — VPS management panel Phase 2

Added manager-based project discovery and restricted controls, process/listener inventory with exposure flags, UFW and fail2ban read views, fixed-argument firewall changes and unban action, and responsive projects/ports/firewall screens. Actions revalidate discovered targets, use one-use step-up approvals, request the VPS password per request, and require TOTP for destructive changes. Added Phase 2 safety tests and updated the VPS API/README/checkpoint. Lint, typecheck, 7 tests, production build and npm audit passed; Linux runtime validation remains pending.

## 2026-12-19 — VPS management panel Phase 1

Added a standalone `vps-panel/` app with React/Vite client, Fastify server, SQLite, enforced route access levels, one-time first-admin enrollment, encrypted mandatory TOTP, one-use recovery codes, CSRF-protected sessions, action nonce binding, password step-up, optional Telegram lockout alert, live system metrics, 1h/24h/7d history, WebSocket updates, audit screen, responsive dark/light UI, and security integration tests. Added the VPS panel API contract and ADR. Typecheck, lint, build, 3 integration tests and npm audit (zero vulnerabilities) pass. Linux sudo, deployed TLS, target VPS and device/browser tests remain unverified. See `plans/checkpoints/PHASE_16_VPS_PANEL.md`.

## 2026-12-19 - Public business directory

Added public, cursor-paged business search and detail APIs, eligibility-checked private logo delivery, public directory and shareable business pages, owner-opted contact display, WhatsApp sharing, navigation and sitemap entries. Added server-only API configuration for local and VPS website runtime. Directory routes never return account email, member IDs, personal address, postal code or GSTIN. Backend and website typecheck, lint, and production builds passed; no tests or live writes were run.

## 2026-12-19 - Business listing privacy controls

Added separate business-listing and business-contact audiences with an explicit public option, matching controls and privacy explanation in the member website business profile editor, and updated API/profile/phase handoffs. Existing records remain unchanged; no anonymous directory route exists yet. Backend and member website typecheck, lint and production builds passed. No tests or live writes were run.

## 2026-12-19 - Phase 1 public homepage

Updated the public homepage hero and registration path, corrected old claims that signup was unavailable, and made the current Free versus unavailable Paid membership status explicit. Added a later-phase opportunity preview and an optional WhatsApp contact action that stays hidden until HBN's official number is configured. Added a shared website environment file to the VPS release instructions. Directory and profile sharing were added in the next slice; direct referrals remain. No live deployment or production contact number was used.

## 2026-12-18 - Member website API integration

Connected remaining member account, feed, reputation, notification, verification and free sponsored pilot APIs. Added Saved posts, My posts, Account settings, Your impact, Rankings and Sponsored campaigns pages. Chat now consumes authenticated live events while REST remains authoritative for message history and receipts. Member typecheck, lint and production build passed; all five existing field-rule tests passed. No signed-in browser/API test was run. Membership purchases and external push delivery remain deferred.

## 2026-12-18 - Admin panel integration

Connected capabilities, profile review decisions, campaign moderation, staff/session controls, member access controls and deletion requests using the existing theme and authenticated request flow. Isolated browser API tests, typecheck, lint, production build and backend integration passed. See admin-panel/API_INTEGRATION.md for coverage and execution.

## 2026-12-18 - Admin access APIs

Backend typecheck, lint, build, 38 unit tests and isolated integration passed.

Added capabilities, super-admin staff directory, member detail, session listing, transactional suspension/restoration and session revocation. Account transitions require a reason, protect super admins, preserve pending registration checks and invalidate existing sessions. See backend/ADMIN_API.md for the full route inventory. Staff provisioning remains the existing bootstrap process. Client wiring and production rollout are pending.

## 2026-12-17 - Member policies

Implemented capped v1 scoring and compensating balance changes, earned badges, super-admin profile review and the free sponsored pilot. Explicit MongoDB ObjectId types fix profile lookup and audit reference casting. Added decision history, account cleanup and concurrency tests. Backend typecheck, lint, Nest build, 38 unit tests, isolated replica-set HTTP and WebSocket integration and disposable admin bootstrap/list passed. No live database, rollout, client UI, device or load checks.

## 2026-12-17 - Shared member backend

- Extended authenticated direct chat with live commands, receipt hints, reconnect catch-up and opt-in presence and typing. Added notification preferences, inbox, seen state and expiring device registration.
- Added private bookmarks, author feeds, owner counts, discovery suggestions, premium location filters, peer rating lists, session controls, private profile export and reviewed deletion requests.
- Backend typecheck, ESLint, Nest build, all 35 Jest tests and isolated MongoDB HTTP and WebSocket integration passed. See [client contracts](../backend/CLIENTS.md#member-backend-update-2026-12-17).
- Next connect new controls in both clients. The live channel assumes one API instance. External push, cross-server fan-out, calibrated points and awards, verification decisions and ad billing/delivery remain open. Membership purchasing is deferred. No production rollout, real mail, load, browser or device tests.

## 2026-12-17 - Mobile profiles and account settings

Added a sliding bottom-tab highlight, directional page transitions and light/dark skeleton states that respect reduced motion. Profile photos use a per-account thumbnail in secure storage. Members can open peer pages from Find and follow lists. Added notification and membership summaries and an account deletion reason and review flow.

## 2026-12-17 - Mobile messaging and navigation

Moved Saved and My posts into Settings. Added a Profile tab and a direct message inbox with search, unread filtering, accepted connection picker, paginated history, text replies and read receipts. The membership and messaging APIs are unchanged.

## 2026-12-17 - Flutter profiles and email verification

Added mobile personal and business profiles, create-time logo upload, privacy controls, independent retry states and a Save action above the keyboard. Email verification uses the previous address, with Change email available. Password recovery also carries the address forward. The backend contracts are unchanged.

## 2026-12-17 - Mobile navigation and interaction design

Updated the Flutter UI with iPhone-style navigation, typography, pill buttons, press feedback and animated reactions. Added cupertino_icons 1.0.8, grouped surfaces and accessible loading, empty and retry states. Member search supports clearing the query. The account sheet keeps sign-out separate from cancellation.

Flutter analysis was clean and all 26 tests passed with simulated accounts. Verified the debug APK signature, updated the connected Vivo to build 8 without clearing storage, and confirmed that Android displayed the app in the foreground. Live writes and iOS were not tested.

## 2026-12-14 - Mobile authentication screens

Removed the Verify email footer button and added a way to resume verification under the email field on registration step one. Updated all four registration steps, forgot password, reset, OTP, loading and retry with themed fields, actions and keyboard-aware scrolling. Existing login, storage, API and password validation rules remain intact.

Static analysis and all 22 Flutter tests passed. The signed Android debug APK (version code 7) was verified. Tests used simulated accounts. No live OTP was requested.

## 2026-12-14 - Mobile sign-in

Applied the shared HBN colors, typography, primary action and outlined controls to sign-in. Added persistent field labels, email-to-password keyboard navigation, keyboard submit and live error announcements. Kept existing validators, session handling and backend contracts.

Static analysis and all 18 Flutter tests passed. The Android debug APK built with version code 6. Windows and ADB did not detect a phone for installation.

## 2026-12-14 - Shared mobile theme and onboarding

Added HbnTheme, HbnPrimaryButton and a responsive Onboarding widget with the existing artwork. Updated progress announcements, swipe and reduced-motion behavior, action sizing, inline errors and busy feedback. Wide landscape layouts put the actions beside the illustration. No API or storage changes.

Static analysis passed and all 16 Flutter tests passed. The Android debug APK built successfully (version code 5) and its signature verified. The USB phone was unavailable during the checks.

## 2026-12-14 - Mobile UI skill setup

Added mandatory mobile skill guidance to AGENTS.md. Verified UI UX Pro Max Flutter search support and enabled the Dart/Flutter plugin 1.0.8 locally. Restart Codex before the read-only audit. No app source changed. Flutter build and tests deferred until an approved screen edit.


## 2026-12-14 - Flutter onboarding and authentication design

Added three illustrated onboarding scenes, replay from sign-in, refreshed authentication screens and a four-step registration form. Each step has three controls including final consent. Validation runs per step and back navigation keeps the draft in memory. The mobile API is unchanged. Widget checks passed at 320 x 568 for registration, including validation, back navigation, consent and OTP.


## 2026-12-14 - Flutter member feed

Replaced the sample timeline and directory with authenticated requests. Added cursor pagination, member-only and public posts, gallery photos, protected image loading, reactions, visible liker lists and paginated comments. No backend contract changes.


## 2026-12-14 - Flutter member authentication

Added production mobile authentication, OS-backed refresh token storage, session rotation, account dialog and authentication tests.


## 2026-12-14 - HBN Members Flutter setup

Added Android and iOS projects, HBN launcher icons, a local sample feed, member search, posting, comments, likes, bookmarks, profile and three Flutter widget tests. No backend changes.


## 2026-12-14 - Member form validation

Added member input examples, field-level feedback, phone and country normalization, image checks and an editable verification email. Covered auth, business setup, profiles, search, social forms, messages, reviews, reports and ads. API contracts unchanged.


## 2026-12-14 - Docker-free VPS release workflow

See VPS-DEPLOYMENT.txt. Deploy as hbn with ./deploy.sh from /srv/hbn/repo on main. The script builds separate releases, preserves shared uploads, creates missing indexes and restarts four user systemd units with readiness checks and code rollback. Existing Nginx routes hindubusinessnetwork.in to loopback 3000, members to 8080, admin to 8443 and api to 5000 after the operator installs the supplied configuration. Member and admin API requests use same-origin proxies to preserve host-only CSRF and refresh cookies. Local development ports are unchanged.

All four typechecks, lints and production builds passed locally. Verified the built sitemap, sign-in link, API URLs and upstream mappings. Backend 35 unit tests and isolated integration passed. Production index initialization passed twice on an isolated replica set. Bash syntax, simulated port collision and health rollback passed. No production accounts or bootstrap were needed. Windows verification did not exercise Linux systemd, nginx -t, DNS, certificates, real email, existing VPS databases or a live deployment. Next, follow the guide on the VPS and verify those items before launch.


## 2026-12-14 - Post images and 30-minute feed refresh

The member composer publishes one optional JPEG, PNG or WebP with a text caption. The approved policy allows 5 MiB and 25 megapixels. Images load on the feed and shared pages with post visibility enforced by the API. Foreground feed, post, likes and comments checks now run every 30 minutes. Manual refresh and ten-post scrolling remain immediate.

Keep backend/uploads/post-images on private persistent disk for this single-server deployment. See backend/CLIENTS.md for the approved review and cleanup policy. Typecheck, lint and builds passed for the API and member site. All 35 unit tests and the isolated integration suite passed, including validation, metadata removal, public and private reads and deletion. No real account changes or staff bootstrap were needed. Chrome at 360 px published a synthetic PNG, verified its rendered width on the feed and public and member detail pages, and deleted it with an isolated test account.


## 2026-12-14 - Infinite member feed and shared posts

The member feed on port 3005 now appends ten posts per cursor request near the bottom, with duplicate protection, a manual fallback and retry. Members can view likes and comments, manage their own text posts and replies, and share public or sign-in-only links. Visible tabs check the first feed page every 30 seconds and offer Show latest posts without moving the reader. Image publishing remains deferred.

Member post and comment bylines and the new GET /posts/:postId/likes endpoint respect member profile visibility, active accounts and blocks in either direction. Public post detail includes totals without liker names or viewer state. Apply the post_reactions compound index (postId ascending, createdAt and _id descending) before production rollout.

## 2026-12-14 - Connected member workspace and admin navigation

The member app on port 3005 now gates all 12 workspace routes through member session restoration and opens the feed after login. API-backed profiles, business editing, Explore, follows, connections, posts, comments, likes, messaging, notifications, reviews, membership and ad drafts replace the previews. Member follows are separate from accepted connections. Apply the new member_follows indexes before production writes. See member-website/README.md and backend/CLIENTS.md for details.

The admin panel on 3003 now has a sticky page header, collapsible desktop sidebar, mobile sheet, role-filtered page finder and account menu. The API remains on 3000.

Typecheck, lint and production builds passed for all three apps. All 35 backend unit tests and the isolated integration suite passed. Headless Chrome used an isolated Nest API and MongoDB replica set with synthetic members for sign-in, cookie refresh, interactions, profile saving, draft CRUD and sign-out. All member routes fit 320 px and the feed also fit 390, 768, 1024 and 1280 px. Admin navigation tests used simulated responses. Local smoke tests covered signed-out protection, API health and CORS. No live accounts were modified. Staff listing and bootstrap were unnecessary and skipped to avoid exposing or writing live accounts.

Remaining checks include real email delivery, business logo submission in a signed-in browser, physical phones and deployment. Post images remain previews, plan changes and billing are unavailable, and ads remain drafts. Messages and notifications use periodic foreground refresh.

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

## 2026-12-14 - Shared client API and admin integration
The shared Nest API now serves profile discovery, blocking, connection-based premium messaging, receipts, notification summaries and WebSocket updates, reviews, ad drafts, and super-admin case review and audit. Reconnected the overview and deletion controls alongside the current directory and separate browser sessions. See [client integration](../backend/CLIENTS.md).

Added a disposable MongoDB replica-set integration suite with synthetic users, simulated email, web and mobile authentication, realtime, authorization and deletion checks. Optional country codes now support the documented empty default. Email verification and password reset consume codes atomically.
## 2026-12-13 — Fix authentication after admin reload
- Corrected the Mongoose type for session owner and replacement IDs so access-token checks can find active sessions after login and rotation.
- Separated member and admin browser cookies and checked the current account role before browser rotation. Member login, verification, refresh and logout now use member cookies.

## 2026-12-13 — Keep admin session across page reloads
- Restore the signed-in admin through the persistent HttpOnly refresh cookie after reload; continue keeping access tokens in memory instead of browser storage.
- Share one startup refresh operation across Strict Mode effect replays to avoid racing refresh-token rotation and invalidating the session. Increased the restore timeout and stopped aborting the in-flight rotation on timeout.
- Share refresh work across startup restoration, member requests, password-change session checks, and logout. Make new login/logout operations wait for an already-running rotation, preventing concurrent token rotation from invalidating the active session.
- Prevent failed member-list refreshes from clearing the admin context; newer login, refresh, and sign-out actions supersede delayed startup restoration.

## 2026-12-13 — Recover expired admin sessions
- Retry browser refresh once after re-syncing the CSRF cookie when the stored CSRF value is stale, including when another tab rotated it.
- Serialize refresh-cookie rotation across browser tabs, preventing parallel page reloads from invalidating each other's session.
- Make Check session visibly report success and return to sign-in with an expiry notice when the refresh cookie cannot restore an admin session.
- Update the Members page recovery text to explain the expired-session path.

## 2026-12-13 — Recover admin member list after access-token expiry
- On a 401 response, the Members page now refreshes the browser session using the existing CSRF-protected HttpOnly refresh cookie and retries the request once with the rotated access token.
- If the refresh session is no longer valid, the provider clears the stale local session so the admin sign-in screen appears instead of repeating the same invalid-token request.
- Admin panel typecheck, lint, and production build pass; live API behavior was not exercised.

## 2026-12-13 — Connect admin member directory
- Added a browser-only, admin-role protected `GET /api/v1/admin/members` endpoint with bounded pagination, escaped name/email search, account-status filtering and status totals. Responses mask email and omit phone, street address, password/session data, GSTIN and private business contacts.
- Replaced the Members placeholder with a responsive live directory showing account state, join date, and safe business profile summary. Account suspension/deletion and role changes remain disabled until the audited permission workflow is implemented.
- Backend and admin panel typecheck, lint, and production builds pass; live API/database behavior was not exercised.

## 2026-12-13 — Fix member email OTP submission
- Disable native constraint validation on the segmented OTP form and validate email state plus the six-digit code in the submit handler, with toast feedback for missing/partial values.
- Removed native `required`/`minLength` from the visually hidden input so browser validation no longer prevents the form submit event.
- Member website typecheck, lint, and production build pass; Next prerendered all 26 routes.

## 2026-12-13 — Simplify member email verification
- Replaced the editable email input with a read-only sent-to display, retained a change-email link to signup, and removed duplicate return links.

## 2026-12-13 — Add member auth password visibility controls
- Added accessible show/hide eye controls to sign-in, registration, and new/confirmation password inputs on reset.
- Improved the email OTP page with six individually styled code slots, signup progress, inbox guidance, and clearer resend/security actions.

## 2026-12-13 — Improve member auth forms
- Added useful placeholders and client-side validation/toast feedback across sign-in, two-step registration, email verification, password recovery, and reset; reset now confirms the new password before sending.
- Member website typecheck, lint, and production build pass; 26 routes prerendered.

## 2026-12-13 — Widen registration form
- Increased the registration form's maximum width at tablet and desktop breakpoints without widening login or password-recovery forms; small-screen sizing remains fluid.

## 2026-12-13 — Build member signup and business onboarding
- Added two-step registration with personal/contact/location fields, password-strength meter and required terms acceptance; verification now creates a browser session and continues to business profile setup.
- Added authenticated business-profile creation with server-validated, private local logo storage, owner-only personal/business addresses, product/service business types, and member-profile creation from verified signup details.
- Connected the member website business setup page, required logo preview/upload, home-feed redirect, and global success/error toast notifications. Backend and member website typecheck, lint, and production build pass; no tests or live email/database/upload operations were run.

## 2026-12-12 — Hide public chrome on member auth pages
- Removed the shared marketing navbar and footer from sign-in, registration, verification, forgot-password, and reset-password routes while keeping the focused auth page layout.

## 2026-12-12 — Accept display-name Resend sender configuration
- Fixed startup validation so `EMAIL_FROM` accepts both a plain email and a display-name sender such as `Hindu Business Network <noreply@example.com>`, while rejecting malformed addresses and header line breaks.
- Added focused environment validation tests and documented the accepted `.env` format. Backend typecheck, lint, build, and Jest pass (6 suites, 35 tests).

## 2026-12-12 — Improve member-site button interactions
- Increased shared button heights and touch targets, added subtle hover/pressed animations and CTA arrow feedback, and respected reduced-motion preferences.

## 2026-12-12 — Verify Resend and initialize development superadmin
- Confirmed the configured Resend API key with a read-only domains request (HTTP 200); the configured sender domain reports `verified`. No email was sent, so delivery remains unverified.
- Confirmed MongoDB connectivity to the development `test` database. It contained no admin accounts, so the authorized bootstrap created one active `super_admin` using a generated one-time password. The password is not stored in project files.

## 2026-12-12 — Polish member workspace UI
- Refined the shared member shell, sidebar and mobile navigation with consistent HBN orange/cream styling, plus clearer page banners and card treatments across the feed, profile, followers, create-post, connections, and feature-status pages.
- Preserved the three-column home feed and two-column layout on every other member route. Member website typecheck, lint, and production build pass; Next prerendered all 25 routes.

- Added member workspace routes for connections, explore, notifications, and messages. The connections screen loads the existing authenticated API’s accepted/incoming/outgoing lists, resolves safe profile projections, and supports lifecycle actions; unsupported features show explicit backend availability states. Updated the member README and Phase 05/12 handoffs.

## 2026-12-12 — Add dedicated member post creation page
- Changed the left-rail action to “Create a post” and added `/member/create-post` with post text, public/member visibility, image preview, character count, publishing feedback, and community guidance.
- Text posts publish through the member-authenticated `POST /api/v1/posts` endpoint. Access tokens stay in memory and can refresh through the existing HttpOnly refresh cookie plus CSRF cookie. Image posts remain preview-only until approved storage is available.
- Kept the three-column shell on the home feed only. Profile, followers, and create-post pages now use the side navigation plus main content column.

## 2026-12-12 — Independent member panel scrolling
- Made the left navigation, center feed, and right profile/discovery panel independently scrollable and hid their scrollbars while preserving touch, wheel, and trackpad scrolling.
- Removed the visible post composer shown in the reference screenshot; replaced its navigation actions with working profile and HBN information links.

## 2026-12-12 — Keep member side panels stationary
- Constrained the member workspace to the viewport and made the center content column the only vertically scrollable area; left navigation and right profile/discovery panels remain stationary.

## 2026-12-12 — Instagram-inspired member feed
- Reworked `/member` into a responsive three-column social layout in HBN’s white/orange theme, with branded left navigation, focused center feed, conversation starter bubbles, composer, sample post, and right profile/suggestions rail.
- Clearly labeled sample content and unavailable member suggestions; no fake member accounts, activity, or counts were added.

## 2026-12-12 — Expand member feed experience
- Redesigned the member feed opening with a photo-led welcome hero, first-step cards for profile and posting, a clearer text/image draft composer, feed empty state, and community-guidelines panel.
- Kept content honest about preview-only publishing and unavailable member/network data; no fabricated activity, member counts, or backend behavior added.

## 2026-12-12 — Simplify member workspace chrome
- Hid the shared marketing navbar and footer on `/member` and all nested member workspace routes while preserving them across home, content, auth, and legal routes.
- Updated member website documentation and handoff notes.

## 2026-12-12 — Member social workspace UI
- Added responsive member feed, profile, and followers pages under `/member`, with shared HBN navigation, post/profile preview states, mobile workspace navigation, and branded white/orange layouts.
- Added a text composer and local image preview (5 MB limit); drafts remain in page state and are explicitly not published or persisted. Follower counts/lists are not fabricated because the backend has no follower model, while connection records do not expose profile details.
- Updated Phase 12/04 handoffs and member website README. Protected feed/profile persistence, member browser session integration, and media uploads remain pending.

## 2026-12-12 — Member website pages and branded email flows
- Added one shared responsive navigation and redesigned multi-column footer across homepage, content, legal, and auth routes. Expanded Explore and How it works sections and redesigned About, How it works, and Membership content in the homepage palette with community photography and motion.
- Connected signup, email verification, password recovery, and reset forms to backend auth endpoints. Added branded, inline-styled HBN email templates with plain-text fallbacks for verification, password reset, and admin codes.
- Read-only Resend API check returned HTTP 200; configured sender did not match a verified domain, so no email was sent. Backend typecheck/lint/build and Jest (5 suites, 32 tests) and member website typecheck/lint/build pass.

## 2026-12-12 — Member demo authentication
- Connected member website sign-in to `POST /api/v1/auth/login` using browser credentials/cookie transport and added the local member-site CORS origin.
- Restricted member login to member-role accounts and added a guarded, create-only development demo member seed command using the existing scrypt format. Created the requested active demo account in Atlas `test`; credentials were not added to tracked files.
- Backend typecheck/lint/build and auth unit tests pass (28 tests); member website typecheck/lint/build pass. Cloud session verification remains incomplete due intermittent Atlas DNS errors; one `/auth/me` probe returned `Session is unavailable`.

## 2026-12-12 — Phase 05 connection lifecycle hardening
- Tightened connection list cursor validation to require canonical Base64URL, exact ISO timestamps, and 24-character ObjectIds; malformed cursor values fail before database access.
- Bound request withdrawal to a connection where the actor is both the requester and a member of that canonical pair.
- Added tests for cursor failures, incoming-only acceptance, requester/participant withdrawal, active target eligibility, and cursor query boundaries.
- Backend typecheck, lint, production build, and Jest pass (4 suites, 27 tests). MongoDB runtime connectivity and directory/history policy remain unresolved.

## 2026-12-12 — AI coder main-branch delivery workflow
- Updated the canonical AI instructions and Claude, Gemini, Copilot, Cursor, and Windsurf entry points to require direct work on `main`, commits to `main`, and pushes to `origin/main` after checks and handoff updates.
- Removed the routine task-branch and draft-PR workflow. Force-pushes and bypassing branch protection remain prohibited; blocked pushes must be reported.

## 2026-12-12 — Phase 04 social feed hardening
- Tightened cursor parsing to accept only canonical Base64URL payloads with exact ISO timestamps and 24-character ObjectIds, returning `400` for malformed cursors before MongoDB queries.
- Added tests for cursor failures, descending keyset boundaries, owner-scoped post edits/deletes, and public post visibility. Documented cursor behavior in the social feed contract.
- Backend typecheck, lint, production build, and Jest pass (3 suites, 17 tests). MongoDB runtime connectivity remains unverified; media and moderation policies remain open.

## 2026-12-12 — Phase 03 profile owner eligibility
- Restricted peer member and business profile reads to accounts that still exist as active members; inactive or role-changed account profiles now resolve as not found.
- Added focused service tests for inactive-owner hiding and member peer-view projection, and documented the privacy rule in the Phase 03 feature/checkpoint docs.
- Backend typecheck, lint, production build, and Jest pass (2 suites, 7 tests). MongoDB runtime connectivity remains unverified.

## 2026-12-12 — Member homepage responsive refinement
- Improved narrow-screen spacing and wrapping in the homepage header, hero, call-to-action buttons, and member-space preview card while retaining the white/orange theme and existing page sections.
- Verified `npx tsc --noEmit --incremental false`, `npm run lint`, and `npm run build`; the build used a temporary writable source copy with the compatible installed dependency tree. The built page rendered at desktop size. Exact phone/tablet viewport testing remains pending because the in-app browser could not apply a viewport override.

## 2026-12-12 — Member website home page experience
- Expanded the member home page with an announcement strip, orange community ticker, local editorial photo, community values, a three-step getting-started path, membership overview, and an FAQ section while keeping the white/orange HBN visual theme.
- Added responsive content layouts, CSS entrance/float motion, card and icon hover feedback, and reduced-motion handling without introducing new dependencies or presenting planned services as live.
- Updated the Phase 12 handoff and website README. Member website typecheck, scoped lint, and Webpack production build pass.

## 2026-12-12 — Admin console UI foundation
- Reworked the signed-in admin console into a responsive branded workspace using the existing shadcn/base-nova components, HBN logo, and stone/amber semantic theme.
- Added workspace navigation previews, a staff identity menu, session refresh and account-security controls, operations overview cards, and empty states that clearly disclose when data/services are not connected.
- No backend, API, permissions, or operational write behavior was added. Updated the Phase 10 checkpoint, admin README, and current handoff. Replaced remote Google font imports with system font stacks; admin typecheck, lint, and production build pass. Browser review remains pending.

## 2026-12-10 — Phase 04 initial social feed backend
- Added text post creation/edit/soft-delete, public/member feed reads, comments, and member likes with unique reaction ownership and cursor pagination.
- Added separate posts/comments/reactions collections, visibility/role guards, bounded DTO validation, and explicit response projections.
- Recorded ADR-002 and updated the Phase 04 checkpoint, API/data docs, status, roadmap, and READMEs. Media, moderation/reporting, and clients remain deferred.
- Backend typecheck, lint, and production build pass. No tests or live writes were run; MongoDB connectivity remains unavailable in the dev environment.

## 2026-12-10 — Windows-safe backend dev watcher
- Replaced the Nest CLI watch restart for `start:dev`/`start:debug` with a TypeScript watch launcher that stops only a live child process and continues watching when the API process exits.
- This avoids the Windows `taskkill /pid ...` crash when Nest CLI tries to kill a process that has already exited. Database connectivity remains a separate runtime requirement.
- Fixed social post/comment `deletedAt` Mongoose type metadata discovered on startup. Backend production build passes; a source rebuild kept the watcher alive without the `taskkill` crash.

## 2026-12-10 — Phase 05 initial connections backend
- Added member-only request, accept, reject, withdraw, list, and remove endpoints with canonical pair uniqueness, current lifecycle state, and bounded cursor pages.
- Enforced token-derived ownership, requester profile prerequisite, active target member visibility, role checks, and response projections that omit contact/profile fields.
- Recorded ADR-003 and updated API/schema/module/status/checkpoint docs. Directory/search, recommendations, block/report, history retention policy, notifications, and clients remain deferred.

## 2026-12-10 — Phase 06 membership read model
- Added versioned membership plan/subscription schemas, the Free baseline, public active-plan catalog, member effective-membership endpoint, and server-side premium entitlement check.
- Premium entitlements are granted only by an active subscription whose period includes the current time. No subscription mutation, checkout, payment provider, manual grant, or price was introduced.
- Recorded ADR-004 and updated the Phase 06 checkpoint, API/database docs, backend README/module guide, status, and roadmap.
- Backend typecheck, lint, and production build pass; tests and live database writes were not run.

## 2026-12-10 — Member auth and legal UI
- Added responsive member sign-in, registration, email verification, password recovery/reset screens and shared form/layout components using shadcn Base UI.
- Added About, How It Works, Membership, Legal Centre, and five pre-launch policy pages with `noindex` on legal drafts; connected primary and footer navigation across screen widths.
- Added package install/run notes and updated Phase 12/website handoff docs. Typecheck, lint, and Webpack production build pass. Registry installation stalled, so local checks use an ignored junction to the existing compatible admin package tree. Port 3004 was occupied during preview; scripts now use port 3005.

## 2026-12-10 — Member website foundation
- Set up `member-website/` as an independent Next.js 16 / React 19 App Router app on port 3005, using Tailwind CSS v4 and shadcn/ui `base-nova` Base UI components.
- Added the first responsive HBN member welcome page, logo asset, and white/orange semantic theme tokens; login/register links remain placeholders pending auth integration.
- Updated the Phase 12 checkpoint, member website PRD, and app README. Initial shadcn CLI and `npm ci` stalled on package registry access; typecheck was attempted but the interrupted install left missing implicit type definitions. Lint and build were not run because local dependencies were incomplete.

## 2026-12-10 — Phase 03 member and business profile API slice
- Added authenticated self-service member/business profile create, read, and update routes plus safe peer profile reads; all ownership is derived from the access token.
- Added Mongoose schemas and validated DTOs with unique owner IDs, visibility settings, private-field projections, and staff-controlled business verification status.
- Documented the profile API, collections, scope, and outstanding verification in the Phase 03 checkpoint and AI-coder handoff.
- Backend typecheck, lint, and production build pass; member profile routes enforce member-role tokens. No tests or live database writes were run. Resend delivery is unrelated and remains deferred.

## 2026-12-10 — AI-coder workflow and backend module dependency fix
- Added shared end-of-task documentation, verification, commit, branch push, and draft-PR rules to the canonical AI instructions, with matching entry-point instructions for Gemini, Copilot, Cursor, and Windsurf.
- Fixed `MembersModule` startup dependency resolution by importing `IdentityModule`, which exports `AuthGuard` and `AuthService`.
- Backend typecheck/lint/build pass after the module wiring fix. The dev watcher compiled with zero errors; a read-only MongoDB ping returned `ECONNREFUSED`, so the API did not reach its local health endpoint and full Nest startup/DI resolution remains unverified until database connectivity is restored.
- Pre-merge review restored the bootstrap super-admin password minimum to 12 characters to match the documented security policy.

## 2026-12-09 — Admin panel shadcn auth UI, direct login, multi-super-admin tooling, and handoff docs
- Fixed backend dev startup failing to resolve `dist/modules/health/health.module` by cleaning generated output once before build/dev startup and disabling Nest's repeated output-directory deletion during watch recompiles; restored standard TypeScript watch compilation.
- Verified `npm run start:dev` compiles with zero TypeScript errors and the freshly emitted health and app modules resolve from `dist`.
- Removed the email OTP/MFA step from admin login per owner request (`POST /api/v1/auth/admin/login` now issues the browser session directly for active `admin`/`super_admin` accounts; removed `POST /api/v1/auth/admin/verify` and `AdminVerifyDto`).
- Updated `UserSchema` and `scripts/bootstrap-super-admin.ts` to allow multiple `super_admin` accounts (for client and developer access), added `npm run admin:list` to display all `super_admin` accounts, and added automatic legacy unique `role_1` index cleanup.
- Fixed Windows Node.js `querySrv ECONNREFUSED` failures via `backend/src/config/dns-fallback.ts`, normalized empty `.env` defaults in `environment.ts`, formatted `backend/.env.example`, and verified `admin:list` and `admin:bootstrap` against MongoDB Atlas.
- Rebuilt `admin-panel/` auth routes (`/`, `/login`, `/forgot-password`, `/reset-password`, `/change-password`, `/verify` redirect) using shadcn/ui (`base-nova`, `stone`/`amber` theme), updated `public/hbn-logo.jpg`, fixed the React Strict Mode `"Checking your session…"` hang in `AdminAuthProvider`, fixed `ThemeHotkey` undefined `event.key` handling, and removed the nested `.git` folder in `admin-panel/`.
- Added root `AGENTS.md` / `CLAUDE.md` and synchronized status, checkpoints, READMEs, and auth docs for AI developer handoff.

# 2026-12-03 — Admin authentication foundation
- Added staff-only admin password login followed by a short-lived, single-use email MFA challenge; member roles cannot use the admin login route.
- Added admin-only identity guard, browser refresh-cookie/CSRF flow, admin session restoration, password recovery UI, and first-super-admin bootstrap command.
- Built the admin panel sign-in experience for MFA, password reset, and secure session restore/logout. Added its development origin and port configuration.
- Documented admin auth endpoints and role/bootstrap limits. Runtime MongoDB/Resend verification and broader admin permissions/management remain pending.

# 2026-12-03 — Member authentication foundation
- Added the Phase 02 identity module with member registration, email OTP verification/resend, login, refresh/logout, password reset/change, and authenticated account lookup.
- Added Mongoose user/session schemas, scrypt password hashing, HS256 short-lived access tokens, hashed rotating refresh credentials, code attempt limits, and browser refresh-cookie CSRF protection.
- Added the Resend email adapter and environment configuration for auth secrets, token lifetimes, OTP lifetime, sender, and API key. Credentials remain local and uncommitted.
- Added auth unit checks and documented routes, security decisions, setup, verification gates, and the Phase 03 handoff. Build, lint, and unit checks pass; cloud MongoDB and Resend delivery still need live verification.

## 2026-12-03 — Homepage ticker, mobile app feature, responsive polish
- Added an accessible, reduced-motion-aware scrolling message strip to the homepage and a planned mobile app section with Google Play and App Store style badges labeled Coming soon.
- Refined homepage layouts for tablet and mobile widths, including more controlled hero scale, section grids, and app preview sizing.

## 2026-12-03 — Expanded interior pages and scrollbar styling
- Added four additional content sections to each non-home marketing page: purpose, how it works, platform plan, and membership.
- Styled the browser scrollbar with a dark maroon thumb and warm neutral track, including a distinct hover state.

## 2026-12-03 — Expanded legal page sections
- Added four focused draft sections to each of the five policy documents, covering privacy controls, service use, community conduct, advertising operations, and browser storage topics.
- Added four guidance sections to the Legal Centre and kept all new service behaviors clearly marked as planned or unconfirmed.

## 2026-12-02 — Reset scroll on page navigation
- Navbar route links now jump to the top before navigation; GSAP reveals and ScrollTriggers are cleaned up and re-created for each route.
- ESLint, TypeScript, and production build pass.

## 2026-12-02 — First-load and navigation loading motion
- Added a branded intro animation on every full page load and a lightweight progress indicator for internal page navigation.
- Set the intro sequence to five seconds total, including its final fade-out.
- Kept loading cues accessible and disabled/reduced them when the visitor requests reduced motion.

## 2026-12-02 — Route scroll and GSAP console fixes
- Reset scroll to the top after pathname changes so Next.js route transitions cannot restore the previous page's bottom position; mark the intentional smooth-scroll setting on `<html>` as Next.js requests.
- Guard home-only orbit animations on routes where those elements do not exist, preventing GSAP missing-target warnings. ESLint, TypeScript, and optimized production build pass.

## 2026-12-02 — Main navigation pages
- Added dedicated Purpose, How it Works, What’s Planned, and Membership pages using the established HBN visual system and transparent pre-launch copy.
- Connected the desktop/mobile navbar and footer to those routes and added all four public pages to the sitemap. ESLint, TypeScript, and production build pass.

## 2026-11-28 — Legal centre and policy drafts
- Added a legal centre with Privacy Notice, Terms of Use, Community Guidelines, Advertising Policy, and Cookie/Storage Notice routes, all linked in the shared footer.
- Marked legal drafts `noindex` and explained current public-site behavior separately from planned member features. No operator identity, contacts, prices, vendors, retention periods, or procedures were fabricated.
- Added `plans/LEGAL_READINESS.md` with official government references and a pre-launch completion checklist. ESLint, TypeScript, and static production build pass.

## 2026-11-28 — Development CSP compatibility
- Allow `unsafe-eval` in the Content Security Policy only in development so React's diagnostics work; production CSP continues to disallow it.
- ESLint and the optimized production build pass.

## 2026-11-28 — Landing page motion polish
- Added a staged hero entrance, a soft seal reveal, and slow decorative motion on the sunburst and brand ribbon.
- Preserved GSAP ScrollTrigger reveals and staggered content motion; reduced-motion preferences disable the added motion.
- ESLint, TypeScript, and optimized production build pass.

## 2026-11-26 — Public landing website
- Added a responsive Next.js public landing page with HBN branding, editorial typography, community and membership content, accessible FAQ disclosures, and clear onboarding status.
- Added deferred GSAP/ScrollTrigger reveals, Animate.css entrance effects, reduced-motion handling, SEO metadata, sitemap and robots routes, image optimization, baseline security headers, and setup documentation.
- Updated the root README and current project status. Fixed the npm-audit finding by moving Sharp to the patched 0.35.5 release line; website dependency audit now reports zero vulnerabilities.
- Next.js compilation and ESLint succeeded. Full build type-checking remains unverified because npm could not complete a clean dependency install and Next.js type declarations are unavailable.

## 2026-11-27 — Landing website visual refinement
- Expanded the responsive content canvas, refreshed colors to match the yellow, saffron, vermilion, and blue HBN emblem, and fixed desktop/mobile navigation visibility.
- Added the planned member journey, platform capability overview, and privacy/trust sections with product status clearly labeled. Added staggered GSAP reveals and subtle orbital motion.
- Fixed the social metadata warning. Website ESLint, TypeScript, production build, and npm audit pass; Windows browser URL detection prevented visual browser review.
- Reduced the hero font and artwork scale to fit standard desktop viewports, clipped decorative rings to prevent horizontal page overflow, and improved tablet/mobile breakpoints.

## 2026-11-26 — GitHub project README
- Added root `README.md` with product overview, chosen MongoDB/Flutter stack, backend setup, current implementation limits, documentation links and security principles.

## 2026-11-25 — User-selected database and mobile stack
- Replaced the initial PostgreSQL/Prisma backend scaffold with MongoDB/Mongoose and local replica-set configuration.
- Updated API health check, package manifest/lockfile, environment variables, database/architecture docs, risks and current status.
- Replaced Expo/React Native mobile planning with Flutter/Dart and documented Flutter architecture/tooling.
- Installed MongoDB integration packages. Docker/MongoDB runtime and Flutter SDK remain unverified.
- Backend build and lint pass; production dependency audit reports zero vulnerabilities. Full audit reports 19 moderate dev-tooling advisories; no breaking forced upgrade was applied.

## 2026-11-25 — Backend foundation started
- Added NestJS/TypeScript backend scaffold with configuration validation, API prefix, security headers, CORS, throttling, Swagger and PostgreSQL health route.
- Added Prisma 7/PostgreSQL adapter integration point, schema/config, environment template and local database Compose file.
- Documented ADR-001 and backend-first Phase 01 status/handoff.
- Dependency installation blocked by npm registry DNS failure; Docker unavailable; no build or database verification performed.

## 2026-11-21 — Phase 00 planning baseline
- Audited empty application directories and inspected HBN logo.
- Created initial product, architecture, database/API, feature, client/admin, UI prompt, AI skills, roadmap and checkpoint documents.
- No app source code, dependencies or configuration changed.
# 2026-12-19 — Commerce and mobile Phase 1 connections (in progress)

- Added approved monthly and annual pricing math, server-side catalog, Razorpay provider boundary, admin commercial settings, checkout and payment status reconciliation, refund requests and processing. Checkout remains disabled by default and requires configured credentials.
- Connected member billing, admin pricing/refund controls, landing price summary and Flutter membership prices. Added mobile direct referrals and fixed public business audience editing.
- Added a draft refund policy page. Production payment, refund, receipt and device validation remain open; see CURRENT_STATUS and Phase 06.
# 2026-12-19 — VPS deployment of commerce and referral release

Deployed `563f16f` to all four HBN services and verified public health, commerce pricing, directory, refund, member login and admin login routes. Added the missing HBN landing runtime API configuration on the VPS so dynamic prices and refund days render correctly. The prior HBN release remains available for rollback. Paid checkout remains disabled pending live gateway setup and verification. Hindi support is deferred by owner request.
# 2026-12-31 — Renewal notices and owner-scoped PDF receipts

Added in-app Premium renewal/expiry notices to the existing web and Flutter inboxes, an authenticated PDF payment receipt endpoint, member web download, and mobile share/save. Super-admin billing settings now store supplier identity fields and snapshot them for new orders. The PDF is labeled a payment receipt, not a GST tax invoice. Live payment and webhook testing remain deferred; checkout was not enabled.
# 2027-01-01 — Timed member Premium prompt

Added a one-minute, once-per-session membership prompt to the member website and Flutter home. It checks backend tier and checkout availability, links to the existing plan screen, and supports a per-account, per-device “Don’t show again today” choice. No offer is shown while checkout is unavailable.
