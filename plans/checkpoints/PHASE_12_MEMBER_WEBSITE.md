# Phase 12 — MEMBER WEBSITE

## 2026-12-30 live membership release

Released the previously built member membership UI from `246a78c` at
`/srv/hbn/releases/246a78c-WsQpBl6f`. VPS backend, landing, member and admin
builds passed and the scoped HBN release reported healthy services. Public
`/member/membership` returned HTTP 200. The catalog still reports checkout
unavailable because the test webhook is deferred. Signed-in browser purchase,
refund and badge visual checks remain open.


## 2026-12-30 membership purchase screens

The member billing page now shows Free, monthly and annual plans, tax-inclusive
totals, Premium benefits, exact prepared-order review, payment result states,
history, reconciliation and refund requests. My profile and visible peer
profiles show a server-derived active Premium badge. Checkout stays disabled
until the deferred test webhook is configured and accepted. Signed-in browser
payment acceptance is pending. Typecheck, lint and production build passed.


## 2026-12-30 VPS release

Member website release `9b5a21e` is live with blue light/dark styling and the
business lead, networking, city-group and education pages. The login and new
route URLs returned HTTP 200. One fictional demo account passed signed-in
read-only API checks and signed out; full browser visual, mutation and phone
acceptance still remain.

## 2026-12-29 blue visual refresh

Updated semantic light/dark colors, system-aware theme switching, the shared
member shell and navigation, auth theme access, notification cards, session
loading/retry UI, profile banner and post composer. The work changes presentation
only; no request, route or model contract changed. The theme persists through
`next-themes`. Reduced-motion preferences stop decorative animation. Typecheck,
lint, production build and all five field-rule tests passed. Signed-in browser
visual review is still pending; no live member data was changed.

## 2026-12-20 full peer profile

Explore, follower and connection profile links now open the same mobile-responsive layout as My profile. Peer fields come from visibility-filtered API projections, the business picture uses a protected read, counts and posts come from the backend, and owner edit controls are absent. Reviews and blocking remain available on the full peer view. Backend typecheck, lint, build and all 53 tests passed, including nine focused profile/privacy cases. Member website typecheck, lint and production build passed. Deployed `6d8ba9f` on the VPS. A signed-in demo member read another demo member's visible profile/business, two posts, counts and WebP business picture; private contacts were absent and anonymous picture read returned 401. Landing, member, admin and VPS panel returned 200; listening sockets stayed at 34. Browser/mobile visual acceptance remains pending.


## 2026-12-20 profile page

My profile now opens an owner profile view with real personal/business data, post and follower counts, a paginated post grid, About, and the existing edit forms. The picture uses a protected owner-only API route; no public-listing opt-in is required to see one's own picture. The mobile layout has a three-column grid, compact statistics and accessible tabs. Missing profile, posts, or image have fallbacks; API errors offer retry. Backend typecheck, lint and build passed; all 48 backend tests passed, including the owner-lookup test. Member website typecheck, lint and production build passed. Deployed `ee8e613` to the VPS. A signed-in demo member's personal/business data, statistics and posts loaded; the picture returned 200 WebP and the anonymous request returned 401. Landing, member profile, admin login and VPS panel returned 200; listening socket count stayed at 34. Browser/mobile visual acceptance remains to be verified.


## 2026-12-20 VPS release check

The member website from commit `8cecf96` built and deployed with the four HBN services. `/member/requirements` and `/login` returned 200. Signed-in posting, responding, billing, and referral screens were not exercised against production; checkout remains disabled.

## 2026-12-20 requirements and billing

Added business requirements to member navigation with submit, browse, private response and owner response controls. Billing now verifies the signed Razorpay callback through the backend before showing payment confirmed and displays any referral credit before tax. The direct-referral page shows available/pending/redeemed credits. Member typecheck, lint and production build passed. Signed-in browser and test payment checks remain pending.

## 2026-12-18 - Full member API connection

Connected account, reputation, ranking, notification, saved-post, author-feed, verification, campaign and sponsored-delivery APIs. Added Saved posts, My posts, Account settings, Your impact, Rankings and Sponsored campaigns pages. Notifications expose inbox, preferences and registered-device removal. Chat uses the authenticated WebSocket for message hints, presence and opt-in typing; REST remains the source for history and receipts. See the member website route guide and API contracts.

## 2026-12-19 - Direct referral dashboard

Added `/member/referrals` with private referral code/link, copy and WhatsApp sharing, and aggregate verified-registration count. Registration accepts `?ref=<code>` and submits the optional code in step one. Rewards are clearly deferred pending paid membership/payment verification and approved terms. Member typecheck, lint and production build passed; no live member/browser API check was performed.

Membership remains read-only. External push delivery and browser device-token registration are not presented as available without a push provider. Real member API behavior still depends on a reachable API and signed-in account. Record final typecheck, lint, build and member validation test results below.

Verification: member typecheck, ESLint, the existing five field-rule tests and production build pass; Next.js generated 35 routes, including the six new pages. No signed-in browser/API run was performed, so live persistence and WebSocket behavior are not evidenced here.

The implementation notes later in this checkpoint record earlier states; the 2026-12-18 entry above is the current member-client coverage.

### Member API integration
- [x] Connect own statistics, points/badges and cursor-paginated reputation history.
- [x] Connect all-time/monthly ratings leaderboard, saved posts and visible author feeds.
- [x] Connect business profile review status and profile-only submission.
- [x] Connect notification inbox, seen markers, preferences and removal of existing device registrations.
- [x] Connect account sessions and revocation, private export and reviewed deletion requests.
- [x] Connect approved sponsored campaign submission, cancellation, aggregate reporting and labeled feed placement events.
- [x] Connect authenticated live chat join, message hints, presence and preference-controlled typing, keeping REST history authoritative.

## 2026-12-17 - Shared API

The shared API adds live chat, alerts, session and account controls and bookmarks. Existing browser transport is preserved. Website adoption remains open. See [client contracts](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-14 - Member form validation

- [x] Add member field examples and validation with accessible error feedback.
- [x] Pass typecheck, lint, production build and five rule tests. A temporary jsdom harness checked business setup, login, reset and shared editor corrections with mocked requests.
- [ ] Verify in a real browser after deployment, including mobile focus and file selection. The in-app browser was unavailable during local checks.


## 2026-12-14 - Post images and 30-minute feed refresh

The member composer publishes one optional JPEG, PNG or WebP with a text caption. The approved policy allows 5 MiB and 25 megapixels. Images load on the feed and shared pages with post visibility enforced by the API. Foreground feed, post, likes and comments checks now run every 30 minutes. Manual refresh and ten-post scrolling remain immediate.

Keep backend/uploads/post-images on private persistent disk for this single-server deployment. See backend/CLIENTS.md for the approved review and cleanup policy. Typecheck, lint and builds passed for the API and member site. All 35 unit tests and the isolated integration suite passed, including validation, metadata removal, public and private reads and deletion. No real account changes or staff bootstrap were needed. Chrome at 360 px published a synthetic PNG, verified its rendered width on the feed and public and member detail pages, and deleted it with an isolated test account.


## 2026-12-14 - Infinite member feed and shared posts

The member feed on port 3005 now appends ten posts per cursor request near the bottom, with duplicate protection, a manual fallback and retry. Members can view likes and comments, manage their own text posts and replies, and share public or sign-in-only links. Visible tabs check the first feed page every 30 seconds and offer Show latest posts without moving the reader. Image publishing remains deferred.

Backend and member typecheck, lint and builds passed, along with 35 backend unit tests and the isolated integration suite. Chrome against a disposable Nest API and MongoDB replica set verified 10/10/3 paging, failed-page retry, post creation/editing/deletion, reactions, comments, public and protected links, sign-in return and widths of 320, 390, 768 and 1280 px. The test used a clipboard stub. Physical-device native sharing remains unverified. Staff listing and bootstrap were skipped because this change requires no access to real accounts.

## 2026-12-14 - Connected member workspace and admin navigation

The member app on port 3005 now gates all 12 workspace routes through member session restoration and opens the feed after login. API-backed profiles, business editing, Explore, follows, connections, posts, comments, likes, messaging, notifications, reviews, membership and ad drafts replace the previews. Member follows are separate from accepted connections. Apply the new member_follows indexes before production writes. See member-website/README.md and backend/CLIENTS.md for details.

The admin panel on 3003 now has a sticky page header, collapsible desktop sidebar, mobile sheet, role-filtered page finder and account menu. The API remains on 3000.

Typecheck, lint and production builds passed for all three apps. All 35 backend unit tests and the isolated integration suite passed. Headless Chrome used an isolated Nest API and MongoDB replica set with synthetic members for sign-in, cookie refresh, interactions, profile saving, draft CRUD and sign-out. All member routes fit 320 px and the feed also fit 390, 768, 1024 and 1280 px. Admin navigation tests used simulated responses. Local smoke tests covered signed-out protection, API health and CORS. No live accounts were modified. Staff listing and bootstrap were unnecessary and skipped to avoid exposing or writing live accounts.

Remaining checks include real email delivery, business logo submission in a signed-in browser, physical phones and deployment. Post images remain previews, plan changes and billing are unavailable, and ads remain drafts. Messages and notifications use periodic foreground refresh.
**Status:** Connected workspace implemented. External checks remain. **Depends on:** prior phases and relevant product/legal decisions.

## Objective
Deliver the approved scope for MEMBER WEBSITE. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Read the member CSRF cookie and send the member scope during browser refresh so staff sessions remain independent.
- [x] Show the signup email as read-only on the OTP page, keep a clear change-email path, and remove duplicate footer links.
- [x] Add keyboard-accessible show/hide controls to every member auth password input.
- [x] Improve the email OTP screen with segmented digit entry, a signup progress marker, inbox guidance, and clearer resend/security actions.
- [x] Ensure OTP submission reaches its handler and validates the complete six-digit code in the form instead of relying on native validation of the hidden segmented input.
- [x] Add descriptive placeholders and client-side validation feedback through toast notifications across every member auth form; require a matching password confirmation on reset.
- [x] Widen the registration form at tablet and desktop breakpoints while preserving its existing narrow-screen layout.
- [x] Add two-step member signup with personal details, live password-strength guidance, mandatory terms acceptance, six-digit email verification, and session establishment.
- [x] Add authenticated business-profile onboarding with a required business logo; completed members are sent to the home feed.
- [x] Add a shared member-site toast provider for auth and onboarding feedback.
- [x] Confirm initial app foundation requirements and dependencies from `plans/website/WEBSITE_PRD.md` and the adopted Next.js web stack.
- [x] Establish a separate `member-website/` Next.js App Router app, shadcn/ui `base-nova` Base UI components, and white/orange semantic theme tokens.
- [x] Add responsive home/about/how-it-works/membership pages, sign-in/registration/email-verification/password-recovery UI, and the legal centre plus five policy draft pages.
- [x] Extend the home page with an announcement strip, orange community ticker, locally generated community image, values, a getting-started path, membership overview and FAQs; add responsive motion and hover feedback with reduced-motion support.
- [x] Add shared responsive header and multi-column footer to public, auth, and legal routes; expand Explore/How it works anchors and About/Membership content using the home-page white/orange style and community image.
- [x] Connect sign-in, registration, verification, and recovery forms to the member backend auth endpoints.
- [x] Add responsive member feed, profile, and followers screens with explicit data-availability states.
- [x] Hide public marketing navigation/footer on member workspace routes while retaining shared chrome on public, auth, and legal routes.
- [x] Expand the member feed preview with responsive welcome, onboarding, composer, community feed, and guidelines sections.
- [x] Redesign `/member` as an Instagram-inspired three-column layout with branded navigation, a focused feed, and profile/suggestions rail; label example content and unavailable discovery states.
- [x] Give member navigation, center feed, and right profile/discovery panels independent scrolling; hide scrollbar visuals.
- [x] Remove the visible post composer at the owner’s request while retaining the labeled feed example.
- [x] Add a dedicated `/member/create-post` screen linked from the left rail; publish text posts through the authenticated API and keep image selection preview-only.
- [x] Restrict the three-column layout to `/member`; use two columns for profile, followers, and create-post routes.
- [x] Apply consistent HBN visual styling and responsive member navigation across all workspace pages while preserving the feed-only three-column layout.
- [x] Increase member-site button touch targets and apply consistent hover/pressed motion with reduced-motion support.
- [x] Hide the public navbar and footer on login, registration, verification, and password-recovery routes.
- [x] Add `/member/connections` with accepted/incoming/outgoing API lists, privacy-filtered profile names, and existing lifecycle actions.
- [x] Connect Explore, notifications, preferences, messages and live chat to the existing member APIs.
- [x] Verify member cookie, CSRF and session behavior in Chrome against isolated MongoDB.
- [ ] Verify email delivery end-to-end after confirming the configured Resend sender domain.
- [ ] Implement only approved backend, data/API, client and admin scope for this phase.
- [x] Update affected product/technical documentation and API/schema contracts.

## Files/modules
- `member-website/`: app routes, Tailwind v4/shadcn config, reusable auth/legal/member workspace components, page content, UI components, theme tokens, logo, and README.
- Member authentication, profiles, business setup, feed, post media, relationships, reviews, chat, notifications, membership read models, reputation, rankings, account settings and approved pilot ads use the documented APIs. Peer lists resolve names through visibility-filtered profile routes and never show account email or private contacts.
- The member feed reads and publishes live posts, including approved image formats, and displays server-selected Sponsored pilot placements. The server controls eligibility, entitlements, verification, campaign status and ranking; clients do not infer access from local state.

## Data and API changes
Registration calls `POST /api/v1/auth/register` with member details, password and terms acceptance; email verification issues a browser session. Business onboarding sends `multipart/form-data` to `POST /api/v1/members/me/business-profile`; the API creates the member profile from verified signup details and stores its logo privately.

## Verification and completion criteria
- [x] Member website typecheck, lint, and production build pass after the OTP submit fix; Next prerendered 26 routes.
- [x] Member website `npm run typecheck`, `npm run lint`, and `npm run build` pass after auth-form validation updates (26 routes prerendered).
- [x] Member website `npm run typecheck`, `npm run lint`, and `npm run build` pass after registration-width adjustment.
- [ ] Unit/integration/authorization checks for changed behavior.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
- 2026-12-13 onboarding verification: `npm run typecheck`, `npm run lint`, and `npm run build` pass; 26 routes prerendered including `/member/business-setup`. No live API session, mail delivery or upload was exercised.
- Repository workflow note (2026-12-12): all AI coding assistants now work directly on `main`, commit completed changes there, and push to `origin/main` after checks and handoff updates. See `AGENTS.md` and the assistant-specific instruction pointers; never force-push or bypass branch protection.
- 2026-12-12 responsive refinement: adjusted mobile header, hero sizing/actions, and member-space card spacing. `npx tsc --noEmit --incremental false` and `npm run lint` passed from the attached task worktree; `npm run build` passed from a temporary writable source copy using the installed compatible dependency tree. The built page was visually inspected at desktop size. Exact phone/tablet viewport testing could not be captured because the available in-app browser did not expose a working viewport override; complete that check when responsive emulation is available.
- Initial shadcn CLI initialization and `npm ci` stalled because npm registry access did not return. The member app currently uses an ignored local junction to the admin app's installed package tree for checks and local preview; the committed package manifest/lockfile remain independently installable once registry access is available. Port 3004 was already occupied during local preview, so member website scripts now use port 3005.
- For the 2026-12-12 home page update, `npm run typecheck`, `npm run lint`, and `npm run build` pass. The local browser showed the updated sections and image at `http://localhost:3005`; refreshing after the final tablet navigation breakpoint adjustment timed out, so the responsive visual review remains incomplete. The shell HTTP request to port 3005 also timed out. An existing dev process on port 3004 was left untouched.
- 2026-12-12: member sign-in now calls the backend and shows the returned member identity; member website origin `http://localhost:3005` is included in backend CORS defaults. A development-only seed command created the requested active demo member in the configured Atlas `test` database; it refuses production/unknown DBs, requires explicit one-time flags for remote seeding, and leaves an existing account untouched. Account creation succeeded, but follow-up MongoDB/API session verification was blocked/intermittent (`querySrv ECONNREFUSED`); one `/auth/me` probe returned `Session is unavailable`, so full browser session continuity needs retesting when Atlas is reachable.
- 2026-12-12: all public/content/auth routes now share the HBN site header and improved footer. Explore and How it works sections were expanded; About, How it works, and Membership editorial pages use the home-page orange/cream styling and community photo. Signup, verify, forgot-password, and reset-password forms now call their API routes. Email delivery itself is not yet verified because Resend did not report the configured sender domain as verified.
- 2026-12-12: added the responsive member workspace at `/member`, `/member/profile`, and `/member/followers`, plus shared-header entry points. The composer creates page-local text/image previews only; follower relationships are not implemented, and profile saving/member feed persistence await secure browser session integration. Image storage/moderation remain policy-gated.
- Workspace verification: `npm run typecheck`, `npm run lint`, and `npm run build` pass from `member-website/`; Next prerendered `/member`, `/member/profile`, and `/member/followers`. No tests were added or run. Browser device review remains pending.
- Chrome verification: `npm run typecheck`, `npm run lint`, and `npm run build` pass; all 20 static pages generated, including the member workspace routes. The header/footer are excluded based on the `/member` pathname.
- Feed expansion verification: `npm run typecheck`, `npm run lint`, and `npm run build` pass after adding the welcome, onboarding, composer/feed, and guidelines sections. No tests were added or run; data and post actions remain preview-only.
- Social-layout verification: member website typecheck, lint, and production build pass after the three-column redesign. Example content is visibly labeled; actual feed/network data remain unavailable.
- Independent-scroll verification: member website `npm run typecheck`, `npm run lint`, and `npm run build` pass; all 20 routes prerendered. Left, center, and right panels use separate hidden-scrollbar scroll containers.
- Composer removal verification: typecheck, lint, and build pass after removing the visible composer and hiding scrollbar visuals on the independently scrollable member columns.
- Post page verification: `npm run typecheck`, `npm run lint`, and `npm run build` pass. Next prerendered all 21 routes, including `/member/create-post`. Text-post API calls use the in-memory access token and cookie/CSRF refresh flow; no live database write or image upload was tested.
- 2026-12-12: added connections, explore, notifications, and messages pages and navigation. Connection actions follow the existing API contracts; discovery, notifications, and messaging remain unavailable states. No live API session or database actions were exercised.
- Verification: `npm run typecheck`, `npm run lint`, and `npm run build` pass from `member-website/`; Next prerendered 25 routes, including the four new member routes. `next-env.d.ts` was restored after the build-generated path change. No tests were added or run.
- 2026-12-12 UI refinement: updated shared workspace shell/navigation and consistent page, card, form, connection, and unavailable-state styling across all member routes. Typecheck, lint, and production build pass; Next prerendered all 25 routes. No tests or live API sessions were run.
- 2026-12-12: increased button touch target heights and added subtle hover, pressed, and icon feedback across shared components and member action controls; reduced-motion users do not receive transform animation.
- 2026-12-12: hid the shared marketing header/footer on `/login`, `/register`, `/verify-email`, `/forgot-password`, and `/reset-password`; focused auth page branding remains within the auth layout.

## Next phase dependency
Next: verify Resend sender-domain ownership and live email delivery, review secure browser session transport against reachable MongoDB, then continue protected profile/member routes. This phase remains incomplete until all applicable criteria are evidenced.
## 2026-12-19 member billing

Membership now reads the commerce catalog, shows before-tax and total prices, starts a Razorpay checkout only when server-enabled, checks captured payment status through the backend, lists payment records and submits refund requests. The refund policy link redirects to the public site. No live gateway keys or test payment were used. Checkout is disabled by default.
## 2026-12-31 payment receipt and renewal notices

The member billing page downloads the backend-issued authenticated PDF instead of serializing a client-made JSON record. The notification inbox links Premium renewal/expiry notices to Membership. Signed-in browser acceptance remains pending.

Member website typecheck, lint and production build passed. Live signed-in receipt download remains untested because checkout is disabled and no live paid order was created.
## 2027-01-01 timed membership prompt

The authenticated member layout now waits a minute before checking membership and checkout. An eligible Free member can view plans or dismiss a modal, with a per-account local-day checkbox. A browser tab sees it at most once per session. No offer appears while paid checkout is disabled.

Member website typecheck, lint and production build passed. The live paid offer cannot be accepted in a signed-in browser until checkout is enabled.
