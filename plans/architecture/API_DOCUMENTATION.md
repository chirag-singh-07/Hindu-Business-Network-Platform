# API Documentation — Initial Contract

## Durable service notices — local slice

The member-only `GET /api/v1/notifications/inbox` now includes
`event-cancelled`, `event-reminder`, `education-approved`, and `education-rejected` kinds with
an activity title and a newly created notice ID. The existing
`PUT /notifications/seen/:id` cursor marks them seen. Event cancellation
creates notices for active registrants atomically with the staff status
change; staff education review creates its notice atomically with the credit
decision. Staff may send one in-app reminder to each currently registered
attendee 1–48 hours before a published event. These are in-app notices only,
without email or device push.

## Learning credits — local slice

Member bearer routes `POST /api/v1/education`, `GET /education/me?before=`
and `GET /education/progress` let an active verified member submit course
attendance and see only their own records. Submission accepts a 32-character
idempotency key, title (8–160), `YYYY-MM-DD` completion date within two years,
integer hours (1–10), and an optional HTTPS proof URL. New submissions are
pending and contribute zero credits. Progress sums hours only for approved
rows. Staff browser routes `GET /api/v1/admin/education?status=&before=` and
`PATCH /admin/education/:id/review` approve a pending submission or reject a
pending/approved submission; rejection or reversal requires a reason of at
least eight characters. Status changes are recorded in a private history.
The proof URL and member identity are not public; credits represent HBN
internal activity, not external certification.

## City groups and events — local slice

Anonymous `GET /api/v1/city-groups/public` lists active groups with optional
city/state filters and `before` cursor; `/public/:slug` reads one group,
`/public/:groupId/events` lists upcoming published events, and
`/public/events/:eventId` reads one published event. These projections exclude
member and staff identities. Member bearer routes `GET /city-groups/me` and
`/me/rsvps` return the caller's membership and event registration pages.
`POST`/`DELETE /city-groups/:groupId/join` join or leave an active group.
The caller's `/me/rsvps` page returns active/attended registrations with an
event snapshot, including a `cancelled` event status so attendees can see
staff cancellation even when the public event link is hidden.
`POST`/`DELETE /city-groups/events/:eventId/rsvp` register or cancel a free
verified member account. RSVP is idempotent and reserves capacity inside a
MongoDB transaction; full, past, cancelled and paused-group events reject new
registrations. Admin browser routes under `/api/v1/admin/city-groups` create,
list and pause groups, create event drafts, publish/cancel events, list RSVPs,
and check in a registered member during the event window. Staff-only
`GET /admin/city-groups/:groupId/report` returns joined member, event,
going and attended counts without personal details.
`POST /admin/city-groups/events/:eventId/reminder` creates a durable,
idempotent `event-reminder` notice for each currently going attendee. It
requires a published event in an active group starting in 1–48 hours and
returns the number of newly notified members. No anonymous guest
contact record or exclusive chapter role exists.

## Networking activity — local slice

Member bearer token required for `/api/v1/networking/*`. `POST /meetings`
accepts `peerId`, 32-character lowercase-hex `clientId`, `topic` (8–160) and
`happenedAt` (ISO date within the past year); an accepted unblocked connection
is required. `GET /meetings?before=<ObjectId>` returns participant-only pages.
`PATCH /meetings/:id/status` accepts `confirmed` or `declined` from the peer,
or `withdrawn` from the initiator while pending. `POST /deals` accepts `leadId`,
`clientId`, `amountMinor` (integer INR paise from 100 to 1e12) and `occurredAt`.
Only the recipient of a won lead can propose a deal, with one active record per
lead. `GET /deals?before=<ObjectId>` is participant-only. `PATCH
/deals/:id/status` accepts `confirmed` or `declined` from the referrer, or
`withdrawn` from the seller while pending. `POST /deals/:id/reverse` accepts a
reason (8–500) from either participant while confirmed, removes the amount
from totals and keeps history. `GET /stats` returns confirmed meeting count,
seller confirmed-deal count and seller amount in INR minor units only to the
authenticated member. `GET /api/v1/admin/networking/meetings` and `/deals`
require an admin browser request; `POST /admin/networking/deals/:id/review`
records a staff flag with a reason without changing member outcomes. Retried
creates with the same sender and client ID return the same record only if the
details match. These routes do not issue payments or referral rewards.

## Business lead referrals — initial slice

`POST /api/v1/business-leads` accepts `recipientId`, `clientId` (32 lowercase hex characters), `title` (8–120), and `summary` (20–1500). A repeated request with the same sender and `clientId` returns the same lead only when the details match. Sender and recipient must be distinct active members with an accepted unblocked connection. Obvious email/phone contact strings are rejected. `GET /business-leads/sent` and `/received` return 20-item pages with `before` ObjectId cursors; `GET /business-leads/:id` is participant-only. `GET /business-leads/stats` returns personal sent, received, and self-reported won counts. `PATCH /business-leads/:id/status` accepts `accepted`, `contacted`, `won`, `lost`, `declined`, or `withdrawn`. Only the recipient may advance/decline and only the sender may withdraw while sent. A new incoming lead appears in `/notifications/inbox` as `business-lead`. `GET /api/v1/admin/business-leads` and `POST /api/v1/admin/business-leads/:id/review` are admin-only and browser-header protected; review accepts `flagged` and `reason`, with staff identity and time saved. No route grants payment credit or verifies reported revenue.

## Public business share identifier

Owner business reads include `publicBusinessId` only as a non-null value when
the listing is Public. Peer business reads include that field only for Public
listings. Mobile QR codes point to `/businesses/:businessId` on the landing
site. The landing API rechecks current listing visibility and owner status
on every request; a previously shared link can become unavailable.

## Peer profile presentation reads

`GET /api/v1/members/:userId/business-logo` requires a member bearer token, rejects blocked or hidden profiles and businesses, and returns the visible business picture as metadata-free WebP with private no-store headers. `GET /api/v1/members/:userId/stats` requires a member bearer token, an active visible member profile and no block in either direction. It returns only visible follower/following counts and published post count, without private points, badges or reputation history. The member website combines these reads with existing filtered profile/business routes and the author feed.


## Member profile picture read

`GET /api/v1/members/me/business-logo` requires an active member bearer token. It derives the business owner from the token, returns that owner's stored business picture as metadata-free WebP, and sends `Cache-Control: private, no-store` plus `X-Content-Type-Options: nosniff`. Missing pictures return 404. No public business-listing opt-in is needed for this owner-only read.

## 2026-12-20 — Business logo upload compatibility

`POST /api/v1/members/me/business-profile` still requires one multipart `logo` file. Supported decoded JPEG, PNG and WebP content is accepted up to 5 MiB and 25 megapixels even if the browser's filename-based MIME label differs. The server stores a resized, metadata-free WebP and rejects unsupported or corrupt bytes.

## 2026-12-20 — Commerce and requirements

See `backend/CLIENTS.md#commerce-and-business-requirements-update-2026-12-20` for signed checkout confirmation, webhook reconciliation, direct referral credits and business requirement routes. The backend remains authoritative for entitlements, public visibility, ownership and staff review. Create new production collection indexes before traffic.

## 2026-12-19 — Standalone VPS panel Phase 1

The VPS management panel is a separate product app under `vps-panel/`, with its API contract in [VPS_PANEL_API.md](VPS_PANEL_API.md). Its `/api` routes use loopback Fastify, cookie sessions, CSRF, mandatory TOTP, read-only metrics and default step-up protection for action routes. It uses local SQLite and is separate from the HBN MongoDB API.

## 2026-12-18 - Member website client coverage

The member website now consumes the extended member API contract in backend/CLIENTS.md: own stats/reputation, monthly and all-time rankings, saved and author feeds, verification submission/status, notification inbox/preferences/device removal, session revocation, data export, deletion requests, sponsored campaign management and feed placement events. Chat authenticates /live with the member access token for presence, typing and change hints; REST remains the source for message bodies, history, sends and receipts. The client does not expose payment actions or browser push registration without configured providers.

## 2026-12-19 - Direct referrals

`POST /auth/register` accepts optional `referralCode` for an active member referrer. `GET /referrals/me` returns the signed-in member's code, active referred-member count and unavailable reward status. See [direct referral rules](../../backend/CLIENTS.md#direct-referrals) for privacy and reward limits.

## 2026-12-18 - Admin access APIs

Added capabilities, super-admin staff directory, member detail, session listing, transactional suspension/restoration and session revocation. Account transitions require a reason, protect super admins, preserve pending registration checks and invalidate existing sessions. See backend/ADMIN_API.md for the full route inventory. Staff provisioning remains the existing bootstrap process. Client wiring and production rollout are pending.

## 2026-12-17 - Member policy APIs

See [client contracts and data changes](../../backend/CLIENTS.md#member-policies-and-apis) for /members/me/reputation, /members/me/verification, /ads/campaigns, /ads/serve, /ads/deliveries/:id/events, /admin/verifications and /admin/ads/campaigns. Super-admin decisions require a browser session, reason and current submission ID or revision. The original business tracker remains read-only. Only the dedicated review API changes verification decisions.

## 2026-12-14 - Post photos and feed refresh

POST /posts accepts the original JSON or multipart/form-data with content, visibility and optional image. Responses include image dimensions (width and height) when attached. GET /posts/:postId/image requires member authentication. GET /posts/public/:postId/image serves only published public posts. Both return WebP with private, no-store caching.

## Feed and shared posts

GET /posts/feed and GET /posts/:id include likes, comments and the current member's liked state. Member posts and comments include authorName only when a peer's profile is visible. GET /posts/:id/likes is member-only and uses limit and cursor. It returns items with userId and displayName plus nextCursor. Hidden, blocked and inactive profiles are omitted. Totals can exceed the number of listed profiles. GET /posts/public/:id adds aggregate likes and comments only, without viewer state or profile names.

## Member web integration

Member-only GET /followers, GET /following and PUT or DELETE /following/:peer support one-way follows. Directory responses include the caller's relationship state. GET /posts/feed adds per-post engagement counts and the caller's like state. See the [client contract](../../backend/CLIENTS.md#member-routes).

## Staff management, 2026-12-14

Browser-only super admins can provision pending members, manage public posts and comments, inspect and remove reviews, add separately attributed staff reviews and manage their own drafts. See the [management route table and projection changes](../../backend/CLIENTS.md#super-admin-record-management).

## Admin reporting endpoints

The guarded GET /admin/overview now includes messaging, reviews, adDrafts, engagement and memberships. See [dashboard fields and UTC reporting rules](../../backend/CLIENTS.md#admin-community-and-services).

Staff browser clients can read messaging receipts, review ratings, ad draft activity, engagement on public posts and comments, and individual member entitlements. See the [six route contracts](../../backend/CLIENTS.md#admin-community-and-services) for field projections, date windows and pagination.

## Client routes added 2026-12-14
See [request fields, permissions, paging and socket protocol](../../backend/CLIENTS.md). Member routes include /directory, /blocks, /conversations, /messages, /notifications, /reviews, /reports and /ads/drafts. The staff API adds /admin/overview, /admin/members/cursor, DELETE /admin/members/:memberId, /admin/reports and /admin/audit. The numbered directory retains its existing GET contract. Only super admins may delete accounts or access reports and audit.
Base `/api/v1`; JSON, OpenAPI, stable error code/message/request ID, cursor pagination. Request/response DTOs are separate from Mongoose documents. Never return raw Mongo documents or allow client-supplied query operators.

Browser `POST /auth/refresh` and `POST /auth/logout` require credentials, `X-Client-Type: browser`, and `X-CSRF-Token`. Members also send `X-Session-Scope: member` to select `hbn_member_refresh` and `hbn_member_csrf`. The admin panel uses the default `hbn_refresh` and `hbn_csrf` pair.

Implemented auth routes: `POST /auth/register`, `/auth/verify-email`, `/auth/verify-email/resend`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/password/forgot`, `/auth/password/reset`, `/auth/password/change`; `GET /auth/me`. Registration requires name, email, phone, street address, city/state/country/postal code, a 12–128 character password, and `termsAccepted: true`; optional `referralCode` attributes signup to an active member. Invalid or inactive referral codes are rejected. Verification creates a session; browser clients receive the refresh credential in the HttpOnly cookie and an access token in JSON. Member `/auth/login` accepts active member accounts only; staff use `/auth/admin/login`. See `../backend/AUTHENTICATION.md` for details.

Admin auth routes: `POST /auth/admin/login` checks active `admin`/`super_admin` credentials and creates a browser session directly; `GET /auth/admin/csrf` refreshes the CSRF token; `GET /auth/admin/me` requires a valid admin or super-admin access token (`AuthGuard` + `AdminRoleGuard`). Admin authentication endpoints require `X-Client-Type: browser` and use the HttpOnly refresh cookie and CSRF validation on refresh/logout.

Staff can query GET /admin/businesses with q (up to 100 characters, literal business name or industry), status (all, pending, verified, rejected, not_submitted) and before (the previous nextCursor). The response includes items (up to 15, newest IDs first), nextCursor and counts for each status across the search. Items contain id, name, type, category, industry, status, createdAt and updatedAt. The verification tracker reads this same projection. Profile-only decisions use the separate super-admin /admin/verifications API. The overview includes businessStats.pending. Numbered member search also matches profile display names.

Admin member directory: `GET /admin/members?page=1&limit=10&status=all|active|pending_verification|suspended&q=` requires an admin or super-admin bearer token and `X-Client-Type: browser`. Page and limit are bounded (limit max 50); search is regex-escaped and capped at 254 characters. The response contains a masked account email, registration name/status/join date, business name/verification state, and status totals. Phone, street/postal address, credentials/session data, GSTIN and business contact details are excluded. This is read-only; access or role changes require a separately approved audited permission flow.

Implemented Phase 03 profile routes (all require an active member access token): `GET/POST/PATCH /members/me/profile`; `GET /members/:userId/profile`; `GET/POST/PATCH /members/me/business-profile`; `GET /members/:userId/business-profile`. Business profile creation uses multipart form data with a required `logo` image (PNG/JPEG/WebP, max 5 MiB), saved under private `backend/uploads/business-logos/` using a random filename; uploads are not statically served. First-time business-profile creation builds the member profile from verified registration data. Ownership is token-derived and peer routes preserve safe, visibility-filtered projections. Business `visibility` accepts `private`, `members`, or `public`; `contactVisibility` accepts the same values independently. The public business directory exposes only explicit public opt-ins. See `../features/MEMBER_PROFILES.md`.

Public business directory (no authentication): `GET /businesses?q=&city=&state=&industry=&category=&before=&limit=`, `GET /businesses/:businessId`, and `GET /businesses/:businessId/logo`. Results require a public business opt-in and active member account. Contacts are returned only after separate public contact opt-in; account email, member ID, address, postal code and GSTIN are never returned. Search terms are literal, length-bounded, and cursor pages use newest business-profile IDs. The profile review flag means content review only. See `../../backend/CLIENTS.md#public-business-directory`.

Phase 04 initial social routes: public `GET /posts/public`, `GET /posts/public/:postId`, and `GET /posts/public/:postId/comments`; member-role routes `GET /posts/feed`, `POST /posts`, `GET/PATCH/DELETE /posts/:postId`, `GET/POST /posts/:postId/comments`, `PATCH/DELETE /posts/comments/:commentId`, and `POST/DELETE /posts/:postId/reaction`. Writes derive author/user IDs from bearer claims. Feed/comment pages use bounded opaque keyset cursors. See `../features/SOCIAL_FEED.md`.
Phase 05 initial connection routes (member bearer token required): `POST /connections/requests`, `GET /connections/requests?direction=incoming|outgoing`, `POST /connections/:connectionId/accept`, `POST /connections/:connectionId/reject`, `DELETE /connections/:connectionId/request`, `GET /connections`, and `DELETE /connections/:connectionId`. Request ownership is token-derived and list pages use bounded opaque cursors; malformed or non-canonical cursors return `400`. Connection responses contain IDs/state/timestamps only; profile data is read through the existing visibility-filtered member routes. See `../features/CONNECTIONS.md` and `ADR-003-CONNECTIONS-LIFECYCLE.md`.
Phase 06 membership routes: public `GET /membership/plans` lists the Free baseline and active configured plans; member-only `GET /membership/me` returns the token owner's effective tier, premium entitlements, and `badge: "premium"` only for an active in-period Premium subscription. Visible `GET /members/:userId` peer profiles include `membershipBadge: "premium"` under the same rule, or `null`; business review remains separate. Owner-scoped commerce checkout, payment status, confirmation, history and refund routes are documented in `../../backend/CLIENTS.md`. Checkout availability is set server-side and remains disabled until provider and signed webhook acceptance. See `../features/MEMBERSHIP.md` and `ADR-004-MEMBERSHIP-ENTITLEMENTS.md`.

Open work includes provider and commercial terms for billing and paid ads, document verification, points calibration, push delivery, Flutter/device and browser acceptance checks, production index rollout, retention, load testing and hosting.

Enforce role, ownership, state, visibility, connection, entitlement and account status server-side. Use idempotency for financial/campaign/message writes, bounded inputs, allowlisted filters/sorts, rate limits and audit records. Use projections to avoid reading/serializing unnecessary PII. Responses omit private contacts, GSTIN, hidden profile attributes, message content, provider secrets and moderation data unless policy authorizes access.

The [member API and WebSocket contract](../../backend/CLIENTS.md#member-backend-update-2026-12-17) covers session management, private profile export and deletion requests, visible author feeds, saved posts, discovery filters and suggestions, ratings, alert preferences and devices. WebSocket /live accepts authenticated version 1 join, leave, send, receipt and typing commands. Recover newer messages via the after cursor. External push still needs a provider.
## 2026-12-31 commerce receipt and membership notices

`GET /api/v1/commerce/payments/:id/receipt` requires the active member bearer and returns a PDF (`private, no-store`) only for that member's confirmed payment, including refunded records. It is a payment receipt, not a GST tax invoice. Super-admin browser `GET/PATCH /api/v1/admin/commerce/settings` includes optional supplier legal name, registered address, GSTIN and SAC; public catalog does not expose them. New orders snapshot those fields. Member `GET /api/v1/notifications/inbox` lazily creates period-specific Premium notices (`membership-renewal-week`, `membership-renewal-day`, `membership-expired`) without duplicates. No external email or push is sent by this flow, and renewal is manual.
