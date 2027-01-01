# Current Status and AI Handoff

## 2027-01-01 — Timed Premium prompt, local work

The signed-in member website and Flutter home now wait one minute before checking the server's effective membership and commerce catalog. Free members see a Premium plans prompt only when `checkoutAvailable` is true. The prompt appears once per browser tab or app session; a checked “Don’t show again today” choice suppresses it for the current local calendar day on that device and member account. The CTA opens the existing membership screen, where exact prices and checkout are handled. No backend route, price or entitlement rule changed. The current live checkout remains disabled, so this prompt will not appear on the VPS until payment setup and acceptance are complete. No deployment occurred in this slice.

Member website typecheck, lint and production build passed. Flutter analysis and two focused widget tests passed, including a 320×568 layout and daily dismissal; the Android debug build passed. Live signed-in purchase acceptance and iOS build remain open.


## 2026-12-31 — Renewal notices and payment receipt, local work

The backend creates period-scoped, duplicate-safe Premium renewal/expiry notices when a member opens the activity inbox (7 days, 24 hours, or after expiry). The member website and Flutter inboxes link these to membership. Confirmed owner-scoped payments now have a server-generated PDF receipt; website download and mobile share/save use the authenticated endpoint. Super-admin commerce settings now accept supplier legal name, address, GSTIN and SAC, and new orders retain a supplier snapshot. These fields are restricted to the admin settings response. Taxable checkout requires all four supplier fields. The receipt is explicitly **not** a GST tax invoice; GST invoice numbering, tax split/place-of-supply, recipient requirements and legal review remain open. Checkout remains disabled pending Razorpay Test Mode webhook setup and acceptance. No live payment or VPS deployment occurred in this slice. Next: finish the GST invoice policy and numbering model, configure the deferred test webhook, then run a signed-in test purchase and refund acceptance.

Backend typecheck, lint, production build and ten focused commerce/receipt/notice tests passed; the earlier full Jest suite passed before the final notice-filter refinement. Member and admin typecheck, lint and production builds passed. Flutter analysis, 78 existing tests, the focused receipt widget test, and the Android debug build passed. No live payment was created.

## 2026-12-30 — Membership member website release

The existing membership purchase and badge work from `246a78c` was deployed
through HBN's scoped release script to
`/srv/hbn/releases/246a78c-WsQpBl6f`. The VPS build passed for backend,
landing, member website, and admin panel; the release created missing indexes
and reported all four HBN services healthy. Public landing, member
`/member/membership`, admin login, and API health returned HTTP 200 after
activation. The public catalog returned `checkoutAvailable=false`,
`providerReady=false`, monthly total ₹590 and annual total ₹5,664. No payment
was created, no production checkout was enabled, and no unrelated site or
service was changed. Signed-in member purchase and profile visual acceptance
remain open until the owner configures the deferred Razorpay test webhook.


## 2026-12-30 — Membership purchase UI and active badge, local work

The member website and Flutter app now show Free, monthly, and annual plans with
server prices, tax, refund terms, and server-reported Premium benefits. Both
prepare an owner-scoped order and show its exact final total, including any
eligible direct-referral credit, before opening Razorpay. They show confirmed,
pending, and failed results, payment history, status checks, and refund actions.
The admin commerce screen blocks the checkout switch while the provider is not
ready. Own and peer member profiles display a paid Premium badge only while the
backend reports an active in-period subscription; the separate business review
badge is unchanged. The live checkout remains disabled until the owner adds the
deferred Razorpay test webhook and the payment flow is accepted end to end.
Backend typecheck, lint, build and all 84 Jest tests passed. Member and admin
typecheck, lint and production builds passed. Flutter analysis and all 78
widget/unit tests and Android debug build passed. No merchant payment was
created or production checkout enabled.

## 2026-12-30 — City event reminders and staff reporting, local slice

Staff can see per-city-group live joined member, event, going and attended
counts without receiving member details. For a published event in an active
group, staff can send one durable in-app reminder per currently registered
member 1–48 hours before its start. Repeating the action creates no duplicate
notice. Member web and Flutter notification inboxes label the reminder and
open City groups. Public invitation links and free-account RSVP are already
live. This slice was deployed as `6ea3e0e` to
`/srv/hbn/releases/6ea3e0e-04jbfzer`. All four HBN user services were active;
API health, public city groups, landing city groups, member login and admin
login returned HTTP 200. The public catalog reported checkout unavailable.
Razorpay Test Mode webhook setup was deferred by the owner, so checkout stays
disabled. Phone push also awaits
a Firebase project and private client/server configuration. The generated
original notification cue could not be transferred into the project, so it
is not installed. Android USB device and iOS build acceptance remain open.

Backend typecheck/lint/build, all 82 Jest tests and the isolated replica-set
networking API check passed. Admin and member web typecheck, lint and build,
Flutter analysis and its initial 75-test suite passed. The targeted reminder
widget test passed with the other nine networking widget tests, and the
Android debug APK built successfully. Final admin lint/build passed.

## 2026-12-30 — BNI networking release on the HBN VPS

Deployed `9b5a21e` with the HBN-only `/srv/hbn/repo/deploy.sh` release workflow.
Backend, landing, member and admin builds passed on the VPS; production indexes
were created for leads, meetings, deals, city groups, notices and education.
The release switched to `/srv/hbn/releases/9b5a21e-IoBzsIAx`, with the prior
`6d8ba9f` release retained for rollback. All four HBN user services were active
and the API, landing, public city-group page, member feature routes, admin login
and VPS panel returned HTTP 200. Public city groups currently have no records.
A fictional demo member signed in and read lead, networking, city-group,
education and notification APIs successfully, then signed out. No live lead,
deal, event, education or payment record was created; staff browser, live write
and physical-phone acceptance remain open. The deployment touched only HBN
services, not unrelated sites.

Razorpay test keys remain private on the VPS. A mode-0600 test webhook secret was
prepared at `/srv/hbn/shared/razorpay-test-webhook.secret`, but is not active in
the backend environment. The owner will configure the matching Razorpay Test
Mode webhook later. `PAYMENT_PROVIDER` remains disabled and the live catalog
still reports `checkoutAvailable=false`; no test checkout was attempted.

## 2026-12-30 — Razorpay test keys installed on HBN VPS

The owner's Razorpay test key pair is now in `/srv/hbn/shared/backend.env` on
the VPS (mode 0600), in addition to the ignored local backend `.env`. The
member website and Flutter app still receive only the publishable key from a
pending backend order; no client configuration or code changed. The live
backend environment was backed up privately as
`/srv/hbn/shared/backend.env.bak-razorpay-20261230T073711Z` before an atomic
update. Only `hbn-api.service` was restarted. Live API health, landing, member
login, admin login and VPS panel returned HTTP 200; all four HBN application
services remained active. The live catalog still reports
`checkoutAvailable=false`. No Razorpay webhook secret is configured and the
provider remains disabled on the VPS. No payment or order was created. Other
sites and their services were not changed.

## 2026-12-29 — Razorpay test key local setup

The owner supplied a Razorpay test key pair. It is stored only in the ignored
local `backend/.env`, with `PAYMENT_PROVIDER=razorpay`. No key or secret was
committed or copied into the member website or Flutter app; both already read
the publishable key ID from the backend's pending checkout response. The local
webhook secret is not configured, so provider readiness and checkout remain
off. A read-only Razorpay test API request authenticated successfully (HTTP
200); no order or charge was created. Backend typecheck, lint, build and focused
provider tests passed. VPS SSH authentication was unavailable from this session,
so the live backend configuration is unchanged. See Phase 06 for rollout gates.

## 2026-12-29 — Member website blue visual refresh

The member website now uses shared blue/navy light and dark color roles to match
the approved mobile visual direction. Its public, auth and member shells offer a
light/dark toggle; the member navigation, session loader, activity inbox, profile
banner and post composer use the new surfaces and spacing. The session gate has
an immediate HBN logo halo, reduced-motion support and clearer retry state.
Member API requests, routes, data models and authentication behavior are
unchanged. See Phase 12 for checks and any remaining visual review.

## 2026-12-29 — Faster-feeling mobile session screen

The session-check UI now shows the HBN logo immediately inside a lightweight
animated halo, with the clearer copy “Opening your HBN space…”, a short welcome
headline and a private-access cue. Reduced-motion settings stop the halo.
Failure retains retry/sign-out and uses a static error halo. The animation
adds no minimum display time and does not alter refresh, membership checks,
session storage or backend calls. Flutter verification and Android build
results are in the Phase 11 checkpoint. The earlier notification-sound export
and locked-phone visual review remain open.


## 2026-12-29 — Mobile visual system and notifications, local slice

After the owner approved the UI audit and blue/glass design, the Flutter app
received shared light/dark color roles, typography and spacing tokens, softly
tinted cards, a restrained glass navigation surface, tab haptics and an animated
system-theme transition. Auth layouts now animate their ambient background on
system appearance changes. The in-app notifications screen now distinguishes
unread items, offers an All/Unread view, relative times, an alert-style preview
and a retry state for preference loading. Existing notification reads, mark-as-
seen and preference writes retain their API contracts. No external push
delivery was added. Flutter tests and build results are in Phase 11. A distinct
original HBN alert cue was generated, but the local audio save tool failed, so
no sound asset was bundled or connected. The final debug APK was installed on
the connected phone without clearing app data, but it remained locked during
visual review.


## 2026-12-28 — Mobile member dashboard, local UI slice

The Flutter app now opens on a dashboard with live, authenticated summaries from
existing business lead, networking, learning, event, notification, referral and
membership endpoints. It shows labeled activity charts and shortcuts to the
existing member screens. Feed remains a separate bottom tab; Chats remains in
the bottom bar. Settings is accessible from the dashboard and no longer appears
in the profile header. Individual failed reads retain usable shortcuts and
show unavailable values rather than invented totals. The two dashboard preview
images use explicitly labeled fictional sample data. No backend or API contract
changed. Flutter verification and Android build results are recorded in
`plans/checkpoints/PHASE_11_MOBILE_APP.md`. Signed-in phone acceptance remains
open.

## 2026-12-28 — Networking acceptance, isolated backend pass

Added a repeatable HTTP acceptance check using a disposable MongoDB replica
set and synthetic accounts. It exercises accepted connections, lead status
authority, meeting confirmation, private closed-business totals and reversal,
event seat limits and cancellation notices, and staff learning approval and
credit reversal. Backend typecheck, lint, build, all 79 unit tests and the
focused integration check passed. This does not establish acceptance on the
live VPS, in a browser, or on a physical phone. Next: roll out the BNI slices
with indexes, then perform signed-in browser/device and event invitation checks
without using fictional demo activity as genuine member evidence. See
`plans/checkpoints/PHASE_BNI_NETWORKING.md`.

## 2026-12-28 — Durable member notices and event invitations, local slice

Staff event cancellations create one durable in-app notice per
registered attendee in the same MongoDB transaction as cancellation. Staff
learning decisions create a member notice with their status change. The
existing member web and Flutter inboxes show and link these notices; city
event cards offer a WhatsApp invitation to the public event page. Backend
typecheck, lint, build and 79 Jest tests passed. Flutter analysis and all 71
tests passed; the final member web and Android build results are in the BNI
checkpoint. Member web typecheck, lint and production build, plus Android
debug build, passed. Live signed-in acceptance, email and device push are
unchanged.

## 2026-12-28 — Staff-reviewed learning credits, local slice

Added private education submissions, server-computed approved-hour totals,
staff approval/reversal with reason and history, and member web, Flutter and
admin screens. The owner approved one internal credit per approved hour, at
most ten per course. Pending/rejected submissions award zero. Backend
typecheck, lint, build and all 77 Jest tests passed; member website and admin
typecheck, lint and production builds passed. Flutter analysis, all 69 tests
and Android debug build passed. Signed-in live acceptance, iOS build and push
delivery remain open.

## 2026-12-28 — Open city groups and events, local slice

Added public shareable city-group/event pages, member web and Flutter discovery/join/RSVP screens, staff group/event publishing and check-in UI, and a NestJS/MongoDB module for group membership and transactional capacity-limited event registration. Event links preserve the event through member sign-in, free registration and email verification. Free verified HBN accounts serve as visitor registration; no separate guest database was added. Groups are open across cities and are not formal chapters. Backend typecheck, lint, build and 72 tests; landing/member/admin builds; Flutter analysis, 67 tests and Android debug build passed. Signed-in live and iOS acceptance remain. See `plans/checkpoints/PHASE_BNI_NETWORKING.md`.

Follow-up: member web and mobile registration lists show staff-cancelled events even after their public links are hidden. The owner approved staff-reviewed learning credits (one per approved hour, maximum ten per course); the local Phase 5 slice is described above.

## 2026-12-28 — One-to-one and closed-business activity, local slice

Added protected meeting and closed-business models/APIs with participant confirmation, private amount projection, reversal history, personal totals, and staff read/flag tools. Member web and Flutter activity screens are implemented. Closed business requires a won lead; only its seller proposes the amount and only its referrer confirms it. Neither a report nor a reversal moves money or changes signup referral rewards. Backend typecheck, lint, build and 68 tests; member website and admin typecheck, lint and production builds; Flutter analysis, 66 tests and Android debug build all passed. Signed-in live and iOS acceptance remain. See `plans/checkpoints/PHASE_BNI_NETWORKING.md`.

## 2026-12-28 — Business-lead referrals, initial local slice

Added a separate business-lead API, member website and Flutter send/track screens, personal counts, recipient inbox alerts, and a staff read/flag view. Sending requires an accepted unblocked connection. The API restricts reads to participants, rejects obvious contact strings, rate-limits sends, and requires recipient-controlled progress or sender withdrawal. Per-sender client request IDs make retries idempotent. This does not verify closed business or award signup reward credit. Backend typecheck, lint, build and 62 tests passed; member website and admin typecheck, lint and production builds passed; Flutter analysis, 64 tests and Android debug build passed. Phase 2 remains open for signed-in live acceptance. See `plans/checkpoints/PHASE_BNI_NETWORKING.md`.

## 2026-12-28 — BNI-inspired mobile networking, first phase

Flutter now exposes existing connection requests (send, accept, decline, withdraw, remove), a paged notification inbox with preferences, member ratings/reviews, city/state directory filters subject to the existing Premium entitlement, and QR/copy/WhatsApp sharing for public business listings. The backend adds `publicBusinessId` to owner business projections and public peer business projections only; private and member-only businesses receive no public link. This does not add BNI-style business-lead referrals, one-to-one logs, TYFCB, CEUs, chapters, visitors or events. Backend typecheck, lint, build and all 54 unit tests passed. Flutter analysis, all 63 tests and Android debug APK build passed. Physical-phone and iOS checks and signed-in live acceptance remain pending. Preserve the unrelated `.worktrees/` directory.

Next: build business-lead referral workflow separately from signup referral credits, with owner-derived sender/recipient, consent-safe contact handling, status history and member/admin views. The remaining chapter/visitor/event model needs a product decision; see `plans/features/BNI_INSPIRED_NETWORKING.md`.

## 2026-12-28 — Flutter blue theme and loading motion

The mobile UI now uses shared blue/white light colors and navy/blue dark colors. The supplied multicolored HBN logo remains unchanged, with a short reduced-motion-aware entrance and a blue frame in the header, onboarding, auth and session screens. The session check uses three pulsing blue dots, static with reduced motion; no artificial session delay was added. Onboarding artwork was repainted in blue shades. Auth, navigation, API calls and data models are unchanged. Flutter analysis passed, all 58 widget/unit tests passed, and the Android debug APK built after the final changes. Visual acceptance on a physical phone and native iOS build remain pending. Preserve the unrelated untracked `.worktrees/` directory.

## 2026-12-21 — Mobile business pictures and member search

The Flutter app now reads protected business pictures for the signed-in and visible peer profiles, feed post authors, the profile tab and member search. The existing on-device photo remains an owner-only override; unavailable or private pictures fall back to the framed icon. Picture futures are cached per signed-in session for five minutes with a 32-entry limit and invalidated after business editing or profile refresh. Search now has clearer hierarchy, lazy result rows, accessible controls and explicit loading/empty/error states. Dart analysis passed, all 56 Flutter tests passed, and the Android debug APK built. No connected-device or iOS visual acceptance was run. The unrelated `.worktrees/` folder was preserved.


## 2026-12-20 — Peer member profile view

Other members now open in the same responsive profile layout as My profile, using member-visible personal and business fields, a protected business picture, visible post/follower/following counts and a paged post grid. Explore, followers and connections link to the full peer view. Owner editing stays exclusive to My profile. The peer picture and stats routes reject private, blocked, missing or inactive profiles; business pictures also require a visible business profile. Backend typecheck, lint, build and all 53 tests passed; member website typecheck, lint and build passed. Deployed `6d8ba9f` to `/srv/hbn/releases/6d8ba9f-TdfkcNO8`. One demo member read another's visible profile/business, two posts, counts and protected WebP picture; private contact email was absent and anonymous logo read returned 401. Landing, member, admin and VPS panel URLs returned 200; listening sockets remained at 34. Browser/mobile visual acceptance is pending.


## 2026-12-20 — Member website profile view

My profile now shows the signed-in member's personal and business details, real post/follower/following counts, a paged post grid, and the existing edit forms. A new member-authenticated, owner-derived `GET /api/v1/members/me/business-logo` serves the private business picture as WebP with no-store headers. Missing pictures fall back to initials. Backend typecheck, lint, build and all 48 tests passed; member website typecheck, lint and build passed. Deployed `ee8e613` to `/srv/hbn/releases/ee8e613-ZS4NTbxC`. A signed-in fictional demo member's personal/business profiles, two posts and counts loaded; its private picture returned 200 `image/webp`, while anonymous access returned 401. Landing, member profile, admin login and VPS panel URLs returned 200; listening sockets remained at 34. Browser/device visual acceptance is still pending. Preserve the unrelated untracked `.worktrees/` folder.


## 2026-12-20 — Business logo upload MIME mismatch fix

Investigated a live member business-setup 400 response. The selected file had a `.png` name and browser PNG MIME label, but its first bytes and Sharp metadata identified valid JPEG (817×1024, 120843 bytes). The old backend required claimed MIME to match detected bytes, so it rejected this otherwise valid photo. New uploads now use decoded bytes as the authority, still enforce supported JPEG/PNG/WebP signatures, 5 MiB and 25-megapixel limits, and save a 1000-pixel-max WebP copy without metadata. The exact failing local file passed the new normalization path (798×1000 WebP). Backend typecheck, lint, build and all 47 tests passed, including four focused logo cases. Deployed `d3b5512` to `/srv/hbn/releases/d3b5512-XPGwVCBd`; all four HBN unit health checks passed. A VPS runtime check accepted a mislabeled JPEG and produced WebP; API health, business setup, admin login, landing and existing VPS panel returned 200, Nginx syntax passed, and listening TCP sockets remained at 34. The member's own upload retry remains unverified.

## 2026-12-20 — Twenty member-only demo image posts

Published twenty clearly labeled fictional image posts through the production post-upload API using the ten demo accounts, with one demo comment and two demo likes per post. The generated PNG test graphics were accepted and stored by the backend as twenty private WebP files. A live database check found 20 published member-only posts from ten authors, 20 comments, 40 reactions, 20 nonempty owner-only image files and no public demo posts. Signed-in feed pagination returned the 20 posts in two ten-post pages, every page item showed image dimensions and engagement counts, and one protected WebP read returned 200. Anonymous access to the member image returned 401 and its public image route returned 404. A repeatable, guarded import/check script is `backend/scripts/seed-demo-posts.cjs`; it reads the ignored local credential file without printing passwords. These fixtures must not be treated as genuine member activity or public testimonials.

## 2026-12-20 — Ten fictional member showcase accounts

Deployed commit `5175920` to `/srv/hbn/releases/5175920-1R3aVUse` and ran its guarded one-time import on the VPS. It created ten clearly labeled fictional Free members, ten populated member profiles, ten business profiles and ten private demo logos. A live database check confirmed ten active member-role users, ten member-only businesses with private contacts and `not_submitted` verification, and zero subscriptions. All ten credentials signed in through the public API and returned their respective member and business profiles. API, landing, member, admin and existing VPS-panel URLs returned 200 afterward; the listening TCP socket count remained 34. Temporary credential-file copies were removed from the VPS. The owner-only local file remains at ignored `private/demo-member-credentials.txt`; it was not committed. These demo accounts intentionally bypass real email verification, have no recorded terms acceptance, and are neither paid nor business-verified. They count as active users in internal analytics; never present them as genuine members or testimonials.

## 2026-12-20 — HBN requirements and commerce release on the VPS

Deployed commit `8cecf96` with `/srv/hbn/repo/deploy.sh` as the `hbn` account. The script built the backend, landing, member and admin apps, created missing production indexes, switched `/srv/hbn/current` to `/srv/hbn/releases/8cecf96-RCmL1Jex`, and passed health checks for all four HBN units. Public API health, requirements list, commerce catalog, landing requirements page, member requirements page, member login and admin login all returned HTTP 200. The existing VPS panel also returned 200. Unauthenticated member requirements, member payments, admin requirements and admin referral-summary routes returned 401. Nginx configuration test passed; listening TCP socket count was 34 before and after. No Nginx or unrelated service configuration was changed.

The live catalog remains ₹590 monthly and ₹5,664 annual including tax, with checkout disabled. The server's Razorpay provider and key settings are absent; no merchant payment, signed webhook delivery, signed-in requirements flow, staff review, or referral reward was tested on the live host. Public requirements list is currently empty. The Flutter app was built locally but is not part of this four-service VPS deployment. Next: configure merchant test credentials privately, verify a real test-mode payment and webhook, finalize tax invoice/legal details, and run signed-in browser/device acceptance before enabling checkout.

## 2026-12-20 — Business requirements, paid checkout confirmation and direct referral credits

Implemented a moderated text-only business requirements module, public landing list/detail pages, member web and Flutter browse/post/respond screens, and an admin review page. Anonymous views show only approved records from active member owners; private responses require member authentication and are visible only to the owner. An isolated MongoDB integration run passed moderation, projection, ownership and response checks as well as the pre-existing suite. Production indexes and deployment remain pending.

Added server-side Razorpay checkout signature verification, raw-body signed webhook handling for captured/order-paid events, and provider status reconciliation before membership activation. The member website and Flutter app now expose payment checkout and history; Flutter uses the official native SDK. The owner chose ₹100 credit per verified direct paid referral toward the referrer's later renewal. Credits mature after the source payment's refund window, are reserved once per checkout, reduce the subtotal before tax, and are revoked/restored on supported refund transitions. Admin billing shows aggregate credit states. The gateway and client paths are implemented but no test or live Razorpay credentials, webhooks, actual payment, receipt invoice, chargeback handling, or production device checkout were verified. Checkout remains disabled by default and must stay off until provider test mode, legal operator/invoice details, index rollout and VPS configuration pass. Abandoned pending orders retain reserved credits for manual reconciliation.

Verification: backend typecheck, lint, build and 43 unit tests passed; isolated MongoDB integration passed once for the new requirement authorization and existing suite. Focused commerce integration passed captured membership, signed-in referral count, ₹100 credit redemption and tax. Later reruns of the large Windows integration harness intermittently terminated with native exit `-1073740791` after its first checks; the focused commerce test remained green. Admin, member and landing typechecks, lint and production builds passed. Flutter analysis, all 51 tests and the final Android debug build passed. Production dependency audit found zero runtime vulnerabilities; `npm ci` reported development dependency findings that need separate review. No VPS deployment or real merchant payment was performed. Next: gateway test-mode transaction and webhook acceptance, chargeback/reversal and pending-order reconciliation policy, finalized receipt/invoice, then release with indexes and browser/device tests.

## 2026-12-20 — VPS panel installed, first-admin setup pending

Deployed the standalone VPS panel from `main` to `panel.hindubusinessnetwork.in` using an isolated Node 24 runtime, dedicated `hbn-panel` account, private `/etc/hbn-vps-panel` configuration and `/var/lib/hbn-vps-panel` SQLite storage. The panel service binds only to 127.0.0.1:4030; its new Nginx site has a valid HTTPS certificate and redirects HTTP. Public UI and API health return 200, and `/api/setup/status` reports `setupRequired: true`. The owner must privately set the `hbn-panel` OS password, then create a short-lived bootstrap token and enroll the first web administrator with TOTP. Protected UI actions, browser/device behavior and recovery are not accepted yet.

The VPS lacked C++ build tools; an APT simulation showed 34 new packages and no upgrades or removals, then `make`/`g++` were installed. Ubuntu restarted containerd; Docker remained active with eight running containers, and the four existing HBN sites returned 200 afterward. The system Node 20 was not changed. Windows panel typecheck, lint, 10 tests (one symlink test skipped) and build passed; Ubuntu panel typecheck, lint, 11 tests and build passed. Fixed the service working directory, release read permissions, isolated Node path, update rollback/health checks and missing Linux native packages in the lockfile. The release update script passed on the VPS after a failed update demonstrated rollback, and the dashboard wrote eight host-metric samples after permitting AF_NETLINK. Public checks returned 401 for an unauthenticated dashboard read and 403 for a write without the correct origin. Operational controls, first-admin setup and recovery remain to be validated. See `vps-panel/README.md` and Phase 16 checkpoint.

## 2026-12-19 — VPS management panel Phases 5 and 6 implemented

Completed the remaining VPS panel phases: Docker inventory, fixed-template Nginx reverse-proxy/certificate operations, cron editor, preview-bound APT upgrades, optional Telegram CPU/memory/disk/service alerts, signed local backups with schedules/restore, disabled-by-default step-up web terminal, Ubuntu 22.04/24.04 install/update scripts, systemd/Nginx/Certbot deployment templates, and install/recovery docs. Windows panel checks pass: typecheck, lint, 10 tests passed (one symlink test skipped on Windows), production build, and `npm audit --audit-level=moderate` (0 vulnerabilities). Vite reports a large lazy-loaded Monaco editor chunk. Linux install, sudo/PTY behavior, target services, DNS/TLS, browser/device acceptance, notifications and backup restore are not verified. Email/SSH failure alerting and S3 backup are not implemented. See Phase 16 checkpoint, VPS panel API contract, ADR-005 and `vps-panel/README.md`.

**Next:** validate installer and operations on supported Ubuntu, complete browser/device acceptance, and perform a recovery drill before calling the VPS panel production-ready.

## 2026-12-19 — VPS management panel Phases 3 and 4 implemented

Added the bounded log viewer (PM2, Docker, approved project systemd, Nginx and configured-root files) with search, severity filter, pause/resume, auto-scroll, download and live WebSocket tail. Added configured-root storage usage/largest-file scan, browsing, bounded upload/download, rename/delete, folder create/empty-delete, Monaco text editor and preview-based cleanup. Filesystem paths reject traversal and symlinks; roots default to `/srv,/var/log`, and read/write sizes and scan counts are capped. The panel asks for current VPS password on each mutation; destructive file and cleanup actions also require TOTP. Typecheck and lint pass; 10 tests pass and the symlink test is skipped on Windows. Production build passes; the editor is lazy-loaded, with language workers emitted separately (larger bundles load only when their editor language is used). `npm audit --audit-level=moderate` reports 0 vulnerabilities. Linux runtime verification remains pending. See Phase 16 checkpoint, API contract and panel README.

## 2026-12-19 — VPS management panel Phase 2 implemented

Owner requested the next VPS panel phase. Phase 2 adds PM2/Docker/project-systemd discovery, listening-port exposure inventory, fixed-argument manager controls, conservative UFW rule controls, and fail2ban unban actions with per-request OS-password verification and TOTP for destructive changes. Responsive client views and safety tests are implemented. Lint, typecheck, 7 tests, build, dependency audit, and diff checks pass. Linux runtime validation remains unverified; UFW/fail2ban read status can be unavailable under the no-passwordless-sudo runtime policy. See `plans/checkpoints/PHASE_16_VPS_PANEL.md`, `plans/architecture/VPS_PANEL_API.md`, and `vps-panel/README.md`.

## 2026-12-19 — VPS management panel Phase 1 implemented, awaiting owner review

Following approval of the standalone VPS-panel architecture, implemented the Phase 1 app in `vps-panel/`: Fastify/TypeScript + React/Vite/TypeScript, SQLite, first-admin bootstrap, mandatory TOTP and recovery codes, step-up authorization framework, read-only host metrics dashboard, seven-day chart history, audit view and WebSocket metrics. Per-route API authorization defaults to step-up; the implemented refresh action asks for the VPS account password each time. Added optional Telegram lockout alerts and the Phase 1 API/architecture docs. This is separate from the HBN member platform database and login.

`npm run lint`, `npm run typecheck`, `npm test` (3/3), `npm run build`, and `npm audit --audit-level=moderate` (0 vulnerabilities) pass in `vps-panel/`. No Linux sudo, HTTPS/Nginx proxy, production VPS, actual TOTP device, or browser/device acceptance was tested. No install/update scripts are included; those remain Phase 6. See `plans/checkpoints/PHASE_16_VPS_PANEL.md` and `plans/architecture/ADR-005-VPS-MANAGEMENT-PANEL.md`.

**Next for the VPS panel:** validate Phases 1–4 on the target Linux host, including sudo, discovered log visibility, configured-root permissions and approved storage actions. Then proceed with Phase 5 only after reviewing those operational limits.

## 2026-12-19 — VPS release 563f16f verified

Deployed `563f16f` via `/srv/hbn/repo/deploy.sh` to `/srv/hbn/releases/563f16f-25c4ruVl`; previous release `8045cd8` remains linked for rollback. All four HBN user services passed the script's health checks. The public API health/catalog/directory, landing homepage/directory/refund, member login/refund redirect and admin login returned HTTP 200. Anonymous `/referrals/me` returned 401. The commerce catalog shows ₹590/month and ₹5,664/year after tax, seven refund days and checkout disabled. The live homepage shows ₹500/month and ₹4,800/year before tax. Fixed a missing VPS landing runtime API setting by creating `/srv/hbn/shared/website.env` and copying it to the current site release, then restarting only `hbn-site.service`; future deploys copy the shared file. Other previously identified listening ports remain present, and `nginx -t` passed. No signed-in browser flows, actual payment, OTP or phone-device checks were run in this deployment. Hindi support is deferred at the owner's request.

## 2026-12-19 - Phase 1 direct referrals
- Added direct referral codes and signup attribution for active member referrers. Email-verified active accounts count on the owner's private `/member/referrals` dashboard. The page supports copying and WhatsApp sharing, and registration accepts links with `?ref=`.
- The API exposes only the current member's code and aggregate count; referral fields are hidden by default. Rewards and multi-level commissions are not active while paid membership/payment verification and reward terms are pending. See `plans/features/REFERRALS.md`.
- Backend and member website typecheck, lint, and production build passed. No automated tests, live database/API behavior, or browser/device checks were run; no production account was changed. Next: review referral abuse/authorization edge cases and complete Phase 1 browser/deployed API checks.

## 2026-12-19 - Phase 1 public business directory
- Added unauthenticated cursor-paged business directory/detail/logo APIs and public website routes at `/businesses` and `/businesses/[businessId]`. Filters cover business name, city, state, industry and category; detail pages have shareable URLs and WhatsApp sharing.
- Responses include only explicitly public business profiles owned by active member accounts. Contact email/phone need a separate public opt-in. Account email, member IDs, street addresses, postal codes and GSTIN are excluded. Logo files remain private and are served only after current public-listing eligibility is rechecked. Reviewed status describes profile content only.
- Added server-only `HBN_API_BASE_URL` configuration for local and VPS site runtime. Backend and website typecheck, lint, and production builds passed for the directory slice. Automated tests and live database/API checks were not run; no user data was changed. Next: complete Phase 1 browser/deployed API checks for directory and referrals.

## 2026-12-19 - Phase 1 business privacy controls
- Added separate owner choices for business listing audience (`private`, HBN members, public directory) and business contact audience (`private`, HBN members, public visitors). Existing business records are unchanged.

## 2026-12-19 - Phase 1 public homepage
- Updated the public landing page hero to the approved “Connect. Collaborate. Grow. Across India.” direction, with CTAs to free registration and the business-opportunity preview.
- Replaced stale “registration unavailable” claims with the current email-verified free signup and business profile flow. The free card only claims account, profile, and member-network access; paid membership remains unavailable and has no invented price/features.
- Clearly labels business leads, exchange, supplier requirements, and savings as later-phase work. Added an optional WhatsApp contact action, hidden unless the official international number is configured.
- The public opt-in business directory and shareable business pages are now implemented. Direct referral tracking remains next in Phase 1.
- Website and VPS release configuration now support `/srv/hbn/shared/website.env` without exposing credentials. Verify the homepage on phone/desktop and deploy after VPS SSH access is restored.

## 2026-12-18 - Member website API integration

Connected the member site to the newer member APIs for saved/author posts, reputation and rankings, notification preferences/inbox/device removal, profile-only business review, account sessions/export/deletion requests, free sponsored campaign management and labeled campaign delivery events. Added matching member routes and authenticated WebSocket hints, presence and typing in chat. Membership stays read-only, push delivery is unconfigured, and payment flows remain deferred. Member typecheck, lint, five field-rule tests and the production build pass. Live signed-in API/browser behavior was not tested. See member-website/README.md, plans/checkpoints/PHASE_12_MEMBER_WEBSITE.md, and plans/architecture/API_DOCUMENTATION.md.

## 2026-12-18 - Admin panel integration

Connected capabilities, profile review decisions, campaign moderation, staff/session controls, member access controls and deletion requests using the existing theme and authenticated request flow. The isolated real-API browser suite passed decisions, session controls, deletion, audit, reload recovery and responsive widths 320, 390, 768 and 1280. Admin typecheck, lint and production build passed. Backend integration passed on isolated MongoDB. No live accounts were modified.

## 2026-12-18 - Admin access APIs

Validation passed with backend typecheck, lint, Nest build, 38 unit tests and isolated integration tests including suspension, restoration, role restrictions and session invalidation. No production accounts were modified.

Added capabilities, super-admin staff directory, member detail, session listing, transactional suspension/restoration and session revocation. Account transitions require a reason, protect super admins, preserve pending registration checks and invalidate existing sessions. See backend/ADMIN_API.md for the full route inventory. Staff provisioning remains the existing bootstrap process. Client wiring and production rollout are pending.

## 2026-12-17 - Member policies

Implemented versioned owner points, earned badges and rating badges. The owner approved profile-only verification and free sponsored delivery. Super admins can now decide and revoke profile reviews and moderate scheduled campaign snapshots. See [policy contracts](../backend/CLIENTS.md#member-policies-and-apis).

Backend typecheck, lint, Nest build, 38 unit tests, isolated replica-set HTTP and WebSocket integration and disposable admin bootstrap/list passed. No live database, rollout, client UI, device or load checks.

Next connect the member, mobile and admin clients. Before rollout inspect legacy profile ID types and deploy indexes on a transaction-capable database. Monitor rating abuse and ad traffic. Document verification, ad billing, membership purchases and external push remain deferred.

## 2026-12-17 - Shared member backend

- Extended authenticated direct chat with live commands, receipt hints, reconnect catch-up and opt-in presence and typing. Added notification preferences, inbox, seen state and expiring device registration.
- Added private bookmarks, author feeds, owner counts, discovery suggestions, premium location filters, peer rating lists, session controls, private profile export and reviewed deletion requests.
- Backend typecheck, ESLint, Nest build, all 35 Jest tests and isolated MongoDB HTTP and WebSocket integration passed. See [client contracts](../backend/CLIENTS.md#member-backend-update-2026-12-17).
- Next connect new controls in both clients. The live channel assumes one API instance. External push, cross-server fan-out, calibrated points and awards, verification decisions and ad billing/delivery remain open. Membership purchasing is deferred. No production rollout, real mail, load, browser or device tests.

## 2026-12-17 - Mobile profiles and account settings

Profile includes framed, device-local photos, post and follow counts, Posts and About. Settings now hosts account and membership controls, deletion request drafts and sign-out. Dart analysis, 47 tests and 6 simulated UI previews passed. Android debug build 11 was signed, installed and cold launched on the connected Vivo. The session restored to Home and the new Profile tab showed setup, counts and Posts and About controls. No account data or messages changed. Physical photo selection, live deletion request handoff and native iOS remain unverified.

## 2026-12-17 - Mobile messaging and navigation

The Flutter app now has Chats and Profile in the bottom bar. Settings opens Saved, My posts, Profile & privacy, Chats and Find members. Dart analysis and 40 tests passed. Android build 10 was signature-verified, installed and launched on Vivo. On the signed-in build 9, both live profile reads returned empty and required-field checks worked. No member data was saved. Profile edits and message sends were tested using mocks. Native iOS verification remains open.

## 2026-12-17 - Flutter profiles and email verification

The Flutter Account icon opens My profile. It loads both self-service records, supports creation and partial edits, and keeps sign-out behind confirmation. The email verification screen now has one code field. Dart analysis, 33 tests, four simulated previews and the Android debug build passed. Build 9 launched on the connected Vivo at sign-in. Both production profile GETs rejected anonymous access with 401. Profile saves were tested with mock HTTP only. Authenticated device reads and native iOS checks remain pending.

## 2026-12-17 - Mobile navigation and interaction design

The Flutter member app now uses HBN light and dark themes throughout. The signed-in screens use Cupertino icons, a rounded tab bar, an account action sheet and a sliding audience selector. The feed, directory, saved and personal posts, composer, comments and likes use consistent spacing and states. No API, storage or session contract changes.

Flutter analysis was clean and all 26 tests passed with simulated accounts. Verified the debug APK signature, updated the connected Vivo to build 8 without clearing storage, and confirmed that Android displayed the app in the foreground. Live writes and iOS were not tested.

## 2026-12-14 - Mobile authentication screens

The owner requested all remaining mobile auth screens together and waived individual screen approvals for this work. Onboarding, sign-in, registration, OTP, recovery, reset, session loading and retry now share the HBN light and dark theme. The sign-in footer ends at Create account. Use Create account > I have a verification code to resume verification. Pending device check when USB is available.

Static analysis and all 22 Flutter tests passed. The signed Android debug APK (version code 7) was verified. Tests used simulated accounts. No live OTP was requested.

## 2026-12-14 - Mobile sign-in

The owner authorized auth work. Sign-in now uses the same light and dark theme as onboarding. The connected-phone preview is still pending. Wait for approval of sign-in before restyling registration, recovery or verification.

Static analysis and all 18 Flutter tests passed. The Android debug APK built with version code 6. Windows and ADB did not detect a phone for installation.

## 2026-12-14 - Shared mobile theme and onboarding

The mobile audit and design system were approved. The shared light and dark Material theme is scoped to the three onboarding slides. Existing session restoration, login, registration and feed behavior are unchanged. Wait for the phone preview and explicit approval before starting another screen.

Static analysis passed and all 16 Flutter tests passed. The Android debug APK built successfully (version code 5) and its signature verified. The USB phone was unavailable during the checks.

## 2026-12-14 - Mobile UI skill setup

Added mandatory mobile skill guidance to AGENTS.md. Verified UI UX Pro Max Flutter search support and enabled the Dart/Flutter plugin 1.0.8 locally. Restart Codex before the read-only audit. No app source changed. Flutter build and tests deferred until an approved screen edit.


## 2026-12-14 - Flutter onboarding and authentication design

Added three illustrated onboarding scenes, replay from sign-in, refreshed authentication screens and a four-step registration form. Each step has three controls including final consent. Validation runs per step and back navigation keeps the draft in memory. The mobile API is unchanged. Widget checks passed at 320 x 568 for registration, including validation, back navigation, consent and OTP.


## 2026-12-14 - Flutter live feed

Mobile feed and directory now use member bearer requests with coordinated refresh. Home loads ten posts at a time. Composer defaults to members only and supports one captioned gallery photo. Reactions, visible liker lists and comments use the production contract. Bookmarks are session-only and My posts filters loaded pages. Flutter analysis, 11 tests, Android debug build, 10 backend social tests and isolated MongoDB integration passed including WebP, audience, counts and cursor checks. Production public feed returned an empty page and the unauthenticated member route returned 401. No production writes. Next verify picker and signed-in cross-client activity on a device. iOS build requires macOS.


## 2026-12-14 - Flutter member authentication

Onboarding, secure session checks, sign-in, registration, email verification and resend, password recovery and sign-out use the production mobile contract. The social feed remains a local preview. Flutter analysis and eight tests passed, including simulated cold start, concurrent refresh, expiry, offline recovery and form flows. Android debug build passed. Live health and unauthenticated auth/me checks returned 200 and 401. No live user credentials or OTP were used. Next verify sign-in, force-stop, relaunch and sign-out with a dedicated account on Android and iOS. iOS build requires macOS.


## 2026-12-14 - Member mobile preview

Flutter 3.38.5 and Dart 3.10.4. Static analysis, three widget tests (also repeated in the root folder) and the Android debug APK build passed. Gradle uses 8.14.3. Flutter doctor reported outstanding Android licenses. No device run or iOS build on this Windows host. The preview uses in-memory samples. Next implement secure mobile sessions and API integration.


## 2026-12-14 - Member form validation

Member forms now show examples, inline errors and focus the first invalid field. Email verification can resume from login. Typecheck, lint, production build, five rule tests and simulated form checks passed locally. Live deployment and real browser checks remain pending.


## 2026-12-14 - Docker-free VPS release workflow

See VPS-DEPLOYMENT.txt. Deploy as hbn with ./deploy.sh from /srv/hbn/repo on main. The script builds separate releases, preserves shared uploads, creates missing indexes and restarts four user systemd units with readiness checks and code rollback. Existing Nginx routes hindubusinessnetwork.in to loopback 3000, members to 8080, admin to 8443 and api to 5000 after the operator installs the supplied configuration. Member and admin API requests use same-origin proxies to preserve host-only CSRF and refresh cookies. Local development ports are unchanged.

All four typechecks, lints and production builds passed locally. Verified the built sitemap, sign-in link, API URLs and upstream mappings. Backend 35 unit tests and isolated integration passed. Production index initialization passed twice on an isolated replica set. Bash syntax, simulated port collision and health rollback passed. No production accounts or bootstrap were needed. Windows verification did not exercise Linux systemd, nginx -t, DNS, certificates, real email, existing VPS databases or a live deployment. Next, follow the guide on the VPS and verify those items before launch.


## 2026-12-14 - Post images and 30-minute feed refresh

The member composer publishes one optional JPEG, PNG or WebP with a text caption. The approved policy allows 5 MiB and 25 megapixels. Images load on the feed and shared pages with post visibility enforced by the API. Foreground feed, post, likes and comments checks now run every 30 minutes. Manual refresh and ten-post scrolling remain immediate.

Keep backend/uploads/post-images on private persistent disk for this single-server deployment. See backend/CLIENTS.md for the approved review and cleanup policy. Typecheck, lint and builds passed for the API and member site. All 35 unit tests and the isolated integration suite passed, including validation, metadata removal, public and private reads and deletion. No real account changes or staff bootstrap were needed. Chrome at 360 px published a synthetic PNG, verified its rendered width on the feed and public and member detail pages, and deleted it with an isolated test account.


## 2026-12-14 - Infinite member feed and shared posts

The member feed on port 3005 now appends ten posts per cursor request near the bottom, with duplicate protection, a manual fallback and retry. Members can view likes and comments, manage their own text posts and replies, and share public or sign-in-only links. Visible tabs check the first feed page every 30 seconds and offer Show latest posts without moving the reader. Image publishing remains deferred.

Member post and comment bylines and the new GET /posts/:postId/likes endpoint respect member profile visibility, active accounts and blocks in either direction. Public post detail includes totals without liker names or viewer state. Apply the post_reactions compound index (postId ascending, createdAt and _id descending) before production rollout.

Backend and member typecheck, lint and builds passed, along with 35 backend unit tests and the isolated integration suite. Chrome against a disposable Nest API and MongoDB replica set verified 10/10/3 paging, failed-page retry, post creation/editing/deletion, reactions, comments, public and protected links, sign-in return and widths of 320, 390, 768 and 1280 px. The test used a clipboard stub. Physical-device native sharing remains unverified. Staff listing and bootstrap were skipped because this change requires no access to real accounts.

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

## 2026-12-14 - Shared client API
The shared Nest API now serves profile discovery, blocking, connection-based premium messaging, receipts, notification summaries and WebSocket updates, reviews, ad drafts, and super-admin case review and audit. Reconnected the overview and deletion controls alongside the current directory and separate browser sessions. See [client integration](../backend/CLIENTS.md).

Open work includes provider and commercial terms for billing and paid ads, verification storage and permissions, calibrated rankings and badges, push delivery, Flutter/device and browser acceptance checks, production index rollout, retention, load testing and hosting.
## Backend session lookup and browser separation (2026-12-13)
- Backend and member site typecheck, lint and production builds passed. Compiled Nest HTTP checks with synthetic users, in-memory collections and a stub directory passed login, two admin refreshes, guarded profile and directory requests, stale token rejection, role and CSRF checks, and independent logout. Live browser and Atlas verification remains open.
- Confirmed that the previous Nest schema treated the session owner as Mixed. The database stored an ObjectId but access-token checks queried with a string. The updated schema casts both session references to ObjectId, including owner filters from bearer claims.
- Staff keep the existing browser cookies. The member website uses separate cookies and sends `X-Session-Scope: member` on refresh. Deploy the API and member website together. Members using the old shared cookies need to sign in again.

## Admin session restoration on page reload (2026-12-13)
- Admin authentication remains in the shared React context with access tokens in memory and refresh credentials in the HttpOnly cookie. Startup now restores through the cookie-backed, CSRF-protected refresh flow.
- A single shared refresh operation deduplicates startup restore, protected-page retries, password-change session restoration, and sign-out waits; the Web Locks API also serializes refresh-cookie rotation across browser tabs. A stale CSRF value is re-synced once before retrying.
- A failed automatic member-list refresh keeps the panel state long enough to show recovery options. Manual session check now re-syncs stale CSRF values once and, when the refresh cookie is invalid, clears stale in-memory auth and returns to sign-in with an explanation. Admin panel checks pass; live browser/API behavior remains unverified.

## Admin member directory token recovery (2026-12-13)
- The Members page handles a `401 Invalid access token` by rotating the browser session through the CSRF-protected refresh endpoint and retrying once. If recovery fails it shows a retry message. A failed manual session check returns to sign-in.
- Admin auth exposes this refresh path to protected data screens while keeping refresh credentials in HttpOnly cookies and access tokens in memory. Admin panel typecheck, lint, and production build pass; a live browser/API session was not exercised.

## Admin member directory update (2026-12-13)
- Replaced the Members workspace placeholder with a live responsive directory connected to `GET /api/v1/admin/members`: server-side name/email search, status filters, totals, and bounded pagination.
- The endpoint requires a browser client header plus an active admin/super-admin bearer session. It returns masked account email, registration name, status, join date, public business name, and business verification state. It has no account mutation controls pending audited staff permissions.
- Backend and admin panel typecheck, lint, and production builds pass. Live API/database behavior has not been exercised in this change.

## Member signup/onboarding update (2026-12-13)
- Email OTP UI refinement: display the signup email as a read-only summary, provide a single change-email link back to registration, and remove the duplicate footer action.
- OTP submit fix: native validation on the visually hidden segmented input was blocking the submit event. The form now runs its own six-digit/email checks and reports incomplete input through toast feedback.
- Added accessible show/hide controls to member sign-in, signup, and both password-reset inputs. Redesigned email verification with a segmented six-digit code entry, progress indicator, inbox guidance, and clearer resend/privacy actions.
- Auth form refinement: added descriptive placeholders, browser-level validation feedback through the global toast provider, six-digit code/phone/country-code formats, password length limits, and password confirmation on reset.
- Member website typecheck, lint, and production build pass after the auth form changes; 26 routes prerendered.
- Registration layout refinement: widened the form at tablet and desktop breakpoints while keeping it constrained to the viewport on small screens.
- Registration now collects first/last name, email, phone, street address, city/state/country/postal code in step 1 and password with requirement meter plus required terms acceptance in step 2. Server records terms version/time.
- Email verification establishes browser auth cookies and access token, then the site moves to `/member/business-setup`. Business setup submits required contact/location/details and PNG/JPEG/WebP logo to the authenticated API; success routes to `/member`.
- Backend creates the member profile from verified registration data, saves logo bytes in ignored `backend/uploads/business-logos/` (UUID name; 5 MiB; signature checked; never statically served), and stores owner-only street/contact data with safe peer projections.
- A global member-site toast provider reports auth/onboarding outcomes. Backend typecheck/lint/build and member website typecheck/lint/build pass. No tests were added or run; no live email delivery or MongoDB write/upload was performed.
**As of:** 2026-12-13 | **Phase:** Phase 03 member/business profiles and Phase 04/05/06 backend slices in progress; Phase 02 auth and Phase 10 admin-auth foundation implemented.

## AI coder delivery workflow
- All AI coders must work directly on `main`, commit there after updating handoff docs and running relevant checks, then push to `origin/main`. Do not create routine task branches or PRs; never force-push or bypass branch protection. See `AGENTS.md` for the canonical rule.

## Member website foundation
- 2026-12-12: removed the public navbar and footer from all member authentication routes while keeping shared public chrome on marketing/legal routes and retaining the existing member workspace behavior.
- 2026-12-12: increased shared member-site button touch targets and added consistent hover lift, pressed-state feedback, arrow-icon nudge, and reduced-motion handling across component, native, and link-style buttons. Member website verification is recorded in Phase 12.
- 2026-12-12: polished the member workspace shell and all member screens with warm HBN surfaces, clearer active navigation, consistent page banners/cards, a responsive mobile section nav, refined profile form layout, and matching feed/post/connections/empty-state styling. Kept the home feed as the only three-column route; other member screens remain two-column. Verification: member typecheck, lint, and production build pass; all 25 routes prerendered. No tests or live API calls were run.
- 2026-12-12: expanded the member workspace navigation and added `/member/connections`, `/member/explore`, `/member/notifications`, and `/member/messages`. Connections use the existing authenticated relationship and privacy-filtered profile APIs, including request accept/reject/withdraw and connection removal. Explore, notifications, and messages are unavailable states because their backend features are not implemented. These routes retain the two-column layout; the three-column arrangement remains limited to `/member`.
- Verification for these additions: member website `npm run typecheck`, `npm run lint`, and `npm run build` pass; Next prerendered all 25 routes. No tests or live authenticated API/database operations were run.
- `/member` alone uses the three-column feed. Profile, followers, and `/member/create-post` use two columns (navigation plus content). The dedicated post page publishes text through `POST /api/v1/posts`, supports public/member visibility, and offers image preview only pending approved storage.
- Member workspace columns scroll independently with scrollbars hidden; member session access tokens stay in memory and refresh uses the HttpOnly session cookie with CSRF validation.
- Member website typecheck, lint, and production build pass after the create-post page; 21 routes prerendered, including `/member/create-post`.
- After hiding the scrollbar and removing the post composer, member website typecheck, lint, and production build pass; all 20 routes prerendered.
- Redesigned `/member` as a responsive three-column social feed inspired by the provided reference: HBN left navigation, center conversation/feed column, and right profile/suggestions panel in the white/orange theme. The example post is labeled as sample; live feed reading and member discovery remain unconnected.
- The shared marketing navbar/footer are hidden on `/member` and nested workspace routes; public, auth, and legal pages retain the shared chrome.
- Added responsive social workspace screens at `/member`, `/member/profile`, `/member/followers`, and `/member/create-post`: white/orange feed with labeled sample content, profile editor preview, follower empty state, and authenticated text-post creation. Profile edits are not saved, no follower model exists, and image uploads remain gated by storage/moderation policy.
- Member sign-in, registration, email verification, and password recovery now call backend auth endpoints. Backend CORS defaults include localhost:3005. On 2026-12-12, the configured Resend key returned HTTP 200 and the configured sender domain status was `verified` via a read-only domains API check; no email was sent. The updated MongoDB connection was reachable in development database `test`; the database initially had no staff accounts, so the authorized bootstrap flow created one active `super_admin`. A strong one-time password was generated for bootstrap and is not recorded in repository files; the account owner should sign in and change it. A prior `/auth/me` probe returned `Session is unavailable`, so browser session continuity still needs a live retest.
- Responsive follow-up: tightened the mobile header, hero typography and actions, and member-space card at narrow widths; phone actions stack below 420px and card rows preserve readable text widths. Typecheck, lint, and production build pass; exact phone/tablet viewport checks remain pending because the in-app browser could not apply a viewport override.
- Phase 12 member website is set up under `member-website/` with Next.js 16, React 19, TypeScript, Tailwind v4, shadcn `base-nova` Base UI, white/orange theme, responsive home/about/how-it-works/membership content, legal centre and five policy drafts, and sign-in/registration/verification/recovery UI. The home page includes an announcement strip, animated community ticker, local community photo, values, getting-started path, membership overview, and FAQs with reduced-motion-aware motion and hover interactions. Development port is 3005 because 3004 was occupied during preview.
- The shared header/footer now wrap every route, and About, How it works, Membership, Explore, and the footer have expanded, responsive content in the existing white/orange style. Auth forms connect to member endpoints; actual email delivery remains pending verified sender configuration. The member website typecheck, lint, and production build pass. Registry access previously prevented `npm ci`; an ignored local junction to the compatible admin package tree is being used for local checks/preview. See the Phase 12 checkpoint for exact evidence and next actions.

## Completed
- Fixed backend startup rejection of the configured Resend `EMAIL_FROM` display-name format (`Hindu Business Network <address>`). Environment validation accepts bare addresses or display-name senders, rejects malformed addresses/header newlines, and setup docs show the supported syntax. Backend typecheck, lint, production build, and Jest pass (6 suites, 35 tests); the local API health route returns HTTP 200 with this environment.
- Expanded the Phase 10 signed-in admin console with responsive shadcn/base-nova navigation and overview, authenticated staff/session controls, account-security shortcut, and non-misleading placeholders for operations without connected admin APIs. Members, verification, content review, businesses, and activity are navigation previews only; metric and audit data are not fabricated. No API or backend changes were made. Admin panel typecheck, lint, and production build pass; system font stacks avoid remote font fetches.
- Phase 00 repository/logo audit and initial planning baseline.
- Root `README.md`, `AGENTS.md`, and `CLAUDE.md` for consistent multi-agent handoff across coding assistants.
- Public Next.js landing website (`website/`) with HBN branding, responsive sections, GSAP scroll reveals, reduced-motion handling, legal draft pages, Purpose/How it Works/What’s Planned/Membership pages, metadata, and security headers.
- Backend NestJS/MongoDB scaffold (`backend/`): configuration validation (`emptyToUndefined` preprocessing for optional/defaulted env vars), development loopback-DNS SRV fallback (`src/config/dns-fallback.ts`), security defaults, Mongoose connection, and MongoDB readiness route (`GET /api/v1/health`).
- Implemented Phase 02 member email/password authentication: registration, verification and recovery codes, scrypt password hashing, signed HS256 access tokens, rotating refresh sessions, browser cookie/CSRF transport, and API contracts.
- Implemented the initial Phase 03 backend profile slice: authenticated member/business self-profile create/read/update APIs, visibility-filtered peer profile reads, Mongoose schemas, validated DTOs, and API/database/feature documentation. Backend `npm run typecheck`, `npm run lint`, and `npm run build` pass. Resend delivery is not required for this profile slice.
- Hardened Phase 03 peer profile reads so only existing active member accounts can be seen, and added focused service tests for inactive-owner hiding and profile projections. Backend typecheck, lint, build, and Jest pass (2 suites, 7 tests); see `plans/checkpoints/PHASE_03_MEMBER_PROFILES.md`.
- Hardened Phase 04 social feed cursor parsing and added tests covering malformed cursor failures, keyset ordering, post owner boundaries, and public visibility. Backend typecheck, lint, build, and Jest pass (3 suites, 17 tests); media/moderation policy and MongoDB runtime remain unresolved.
- Hardened Phase 05 connection cursor validation and withdrawal authorization; added focused lifecycle and pagination tests. Backend typecheck, lint, build, and Jest pass (4 suites, 27 tests); directory/history policy and MongoDB runtime remain unresolved. See `plans/checkpoints/PHASE_05_CONNECTIONS.md`.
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
- Send controlled verification and recovery messages to validate the branded templates end-to-end; the Resend sender domain is verified. Admin email-code messages are not part of the current direct-login flow.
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
- Resend API key and configured sender domain are verified by a read-only API check; live delivery remains unverified because no email was sent.
- On Windows setups where Node's `dns.getServers()` returns `127.0.0.1`, `mongodb+srv://` lookups fail without a DNS fallback; `src/config/dns-fallback.ts` handles this in non-production environments.
- Live headless browser verification via Chrome DevTools could not connect on this machine because Chrome remote debugging was not active; `admin-panel` `typecheck` (`tsc --noEmit`) and `lint` (`eslint`) pass, and `backend` `typecheck`, `lint`, `build`, `jest` (4/4 tests), and `npm run admin:list` pass.
- Flutter preview initialized. See Phase 11 for tooling checks.

## Exact next task
Review the new client contract, exercise signed-in browser and device clients, approve retention and production index deployment, and decide billing, evidence and reputation rules before extending those flows.

## Handoff
Read `AGENTS.md`, this file, `ROADMAP.md`, `RISKS_AND_DECISIONS.md`, `architecture/ADR-001-BACKEND-STACK.md`, and the relevant checkpoint. Preserve MongoDB/Mongoose and Flutter/Dart as active decisions, and preserve the `admin-panel/` shadcn `base-nova` preset (`bJMTbSeu`). Update status, checkpoint, and changelog each session.
# 2026-12-19 — Commerce and cross-client work in progress

The owner set a ₹500 monthly base price, 20% annual discount, 18% checkout tax and seven-day refund request window. Razorpay is the selected first provider; credentials and official WhatsApp number are not supplied. GA4/Meta are deferred. New commerce code exposes a dynamic catalog, versioned admin pricing and contact settings, checkout orders, provider verification, receipt data, refund requests and staff refund processing. Checkout is disabled by default. No live payment, refund or production deployment has been verified. The legal operator, support address, tax invoice requirements and Razorpay account setup must be confirmed before enabling live payments. Referral rewards remain disabled because no reward terms were supplied. Mobile has a referral screen and public business privacy controls. The marketing site has a live catalog price summary and draft refund route. Complete remaining phase scope and test it before calling the platform finished.
