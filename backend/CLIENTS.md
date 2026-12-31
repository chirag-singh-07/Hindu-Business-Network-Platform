# Connecting the HBN clients

The member `notifications/inbox` includes durable `event-cancelled`,
`event-reminder`, `education-approved`, and `education-rejected` items with `title`. Their IDs
are new at decision time and work with the existing seen-through endpoint.
Event and learning notice links open City groups or Learning & credits. No
email or external device push is sent for these service notices.

`/education` accepts member course attendance with a stable 32-hex client ID,
title, recent completion date, 1–10 hours and optional HTTPS proof link.
`/education/me` and `/education/progress` are owner-only; pending courses earn
zero credits. Staff browser routes under `/admin/education` review and may
reverse approved credits with a reason. Credits are an HBN internal measure.

`/city-groups/public` and related group/event reads are anonymous and power
shareable landing pages. Free verified member accounts use `/city-groups/me`,
`/me/rsvps`, group join/leave and event RSVP/cancel routes. Staff create and
publish groups/events and check in RSVP members through admin browser routes.
Staff can read a group activity report and send a one-time in-app reminder
1–48 hours before an event. The reminder is visible in the member inbox.
City groups are open and not formal chapters. Event seats use MongoDB
transactions; production requires the existing replica-set prerequisite.

`/networking/meetings` and `/networking/deals` are private member activity
routes. A meeting requires peer confirmation; a seller-proposed pre-tax INR
deal amount requires referrer confirmation. `/networking/stats` returns only
the caller's confirmed meeting count, seller deal count and seller amount.
See API documentation for status authority, reversal and staff flag rules.

Business-lead introductions use `/business-leads` and are separate from registration referral credits. See `plans/architecture/API_DOCUMENTATION.md` for participant status rules. New incoming leads appear in `/notifications/inbox` as `business-lead`; personal counts are at `/business-leads/stats`. Staff can read and flag cases without changing outcomes. No third-party contact field is stored; `won` is a member report, not verified commerce.

## Mobile networking additions (2026-12-28)

The existing member-authenticated `/connections` lifecycle, `/reviews/:subject`,
`/notifications/inbox`, `/notifications/preferences`, and city/state `/directory`
filters are now exposed in Flutter. `GET /members/me/business-profile` adds
`publicBusinessId: string | null`; `GET /members/:userId/business-profile`
adds `publicBusinessId` only for a public listing. The ID refers to the
existing `/businesses/:businessId` public page. No ID is returned for a
private or members-only listing. The public endpoint remains the authority
for current visibility and owner status when a shared link is opened.

## Peer profile presentation (2026-12-20)

Authenticated member reads `GET /members/:userId/business-logo` and `GET /members/:userId/stats` support the peer profile page. Both reject hidden, blocked or inactive members; the picture also requires a member-visible business profile. The picture is served as no-store WebP. The counts response contains `posts`, `followers` and `following` only. Continue to use the peer profile and business projections for actual details; neither endpoint grants private contact, GSTIN or owner edit access.


## Commerce and business requirements update (2026-12-20)

Checkout requires `PAYMENT_PROVIDER=razorpay`, the server key ID/secret, a separate `RAZORPAY_WEBHOOK_SECRET`, and the super-admin checkout switch. `POST /commerce/payments/:id/confirm` accepts `{paymentId,signature}` from Razorpay Checkout, verifies it against the stored server-created order ID and reconciles captured provider status before activating membership. `POST /commerce/webhook` verifies the signature over the exact raw body and event ID; captured/order-paid events query the provider and use idempotent reconciliation. Checkout stays disabled without complete server configuration. Member payment records include `creditAppliedMinor`; tax is recalculated after a referral credit. No automatic renewal is configured, and the downloaded receipt remains a payment record rather than a finalized tax invoice.

The direct-referral reward is ₹100 toward one later renewal, available after the referred member's verified paid order passes its refund window. `GET /referrals/me` includes counts and available minor-unit credit. Super admins can read aggregate credit status at `GET /admin/commerce/referrals` and cursor-paged credit records at `GET /admin/commerce/referrals/list`. See `plans/features/REFERRALS.md` for reversal and open chargeback rules.

Business requirements are text-only and moderated. Anonymous `GET /requirements/public` and `GET /requirements/public/:id` expose approved records from active members only. Member routes `GET /requirements/mine`, `POST /requirements`, `PATCH /requirements/:id/close`, `POST /requirements/:id/responses` and owner-only `GET /requirements/:id/responses` derive identity from the bearer token. Staff browser routes `GET /admin/requirements` and `POST /admin/requirements/:id/review` support approval/rejection with a reason. See `plans/features/BUSINESS_REQUIREMENTS.md`.

## Commerce (2026-12-19, not yet live-payment verified)

Public `GET /api/v1/commerce/catalog` supplies prices in minor INR units, tax, refund days, WhatsApp contact and `checkoutAvailable`. Member bearer routes `POST /commerce/checkout`, `GET /commerce/payments`, `POST /commerce/payments/:id/sync`, and `POST /commerce/payments/:id/refund` are token owner scoped. Super-admin browser routes `GET/PATCH /admin/commerce/settings`, `GET /admin/commerce/payments`, and `POST /admin/commerce/payments/:id/refund` require `X-Client-Type: browser`. Configure the provider secrets listed above on the backend server, then enable checkout in admin after test mode acceptance. The current downloaded receipt is a payment record rather than a finalized tax invoice. Confirm legal operator, support and invoice details before enabling production checkout.

## Direct referrals (2026-12-19)

- `POST /auth/register` accepts optional `referralCode` (20 hexadecimal characters). It must match an active member's code; invalid or inactive codes are rejected. New accounts receive a unique code automatically.
- `GET /referrals/me` requires an active member bearer token and returns that member's unique referral code, verified direct registration count, and reward status. Existing members receive a code on first dashboard access.
- Share registration links as `/register?ref=<code>`. The backend records one referrer on an account. Only active member accounts count as verified registrations; responses contain aggregate counts and no referred-user identities or contact data.
- Attribution is direct only. Paid referral credits use verified captured payments and a post-refund-window eligibility date. There are no cash payouts or multi-level commissions.

## Member policies and APIs

All routes below use the /api/v1 prefix. Use the member bearer for self-service and the super-admin bearer with X-Client-Type browser for /admin routes. Paginated reads accept limit (1–50, default 20) and before (previous nextCursor). POST returns 201, GET and PATCH return 200. Refresh the relevant queue on a 409 stale decision.

### Active membership badge and exact order review

The public `GET /commerce/catalog` includes `providerReady` as a boolean,
without revealing provider secrets. Member clients must show the exact
owner-scoped order total returned by checkout, including any referral credit,
before opening Razorpay. `GET /membership/me` returns `badge: "premium"` only
for an active in-period Premium subscription. Visible peer profile reads return
`membershipBadge: "premium"` or `null`. Paid membership does not imply staff
business verification.

### Points and badges

- GET /members/me/stats adds points and badges. GET /members/me/reputation returns current, rules, items and nextCursor. Items contain revision, version, profile, verification, reviews, total, signed delta and createdAt. The first entry records the starting balance. On either read the API reconciles live facts transactionally and appends only changed component balances to reputation_ledger. Changes between reads are combined. A unique owner/revision index prevents duplicate credits.
- Version 1 awards 50 for a display name, headline and bio together, 100 for a currently approved business submission and 20 per retained 4–5 star review from another active member, up to ten reviews. Maximum 350. The existing one-review-per-pair index applies. Staff and removed reviews are excluded. Blocking a critic cannot erase a rating from the owner's score. Points have no cash value, purchase effect or entitlement.
- Badges include profile_complete, business_profile_reviewed, trusted (at least three reviews averaging 4 or more) and top_rated (at least five averaging 4.5 or more). Stats also includes premium only during effective entitlement. GET /rankings adds the two rating badges calculated from the visible reviews in the selected period. Existing average/count sorting and privacy filters remain. Personal point history stays private.

### Business profile review

- POST /members/me/verification submits the current profile, initially or after rejection. GET /members/me/verification returns status, submittedAt and reason. No evidence or uploads. Only the applicant and super admins receive the current reason.
- GET /admin/verifications?status=pending|verified|rejected defaults to pending. Use the returned reviewId for PATCH /admin/verifications/:reviewId with action approve or reject for pending submissions, or revoke for a verified one. Include a nonblank applicant-facing reason up to 500 characters. Revocation returns the profile to rejected. Each resubmission creates a fresh reviewId.
- Check that the business name, type, offerings and description agree with the website when supplied. Reject misleading or contradictory claims and explain what to correct. Treat websites as untrusted text. Never include personal data in reasons. Display the badge as “Business profile reviewed”. It gives no assurance about legal identity, tax registration or transaction quality.
- Any actual change to business details except visibility preferences invalidates pending and decided reviews. The business_profiles record stores the current review ID, submission time and private reason. Each staff decision writes a private reason and action to admin_audit_logs in the same transaction. The general audit endpoint omits reasons and subject IDs.

### Free sponsored placements

- POST /ads/campaigns takes draftId, clientId (stable UUID per submission), startsAt and endsAt (UTC ISO timestamps ending in Z). Start within 30 days, allowing five minutes of clock skew, and run at most seven days. Only one open campaign per advertiser. Editing a draft leaves the submitted creative unchanged. Cancel and submit a new revision with a new UUID to change it.
- GET /ads/campaigns lists own campaigns with aggregate served, impressions and clicks. POST /ads/campaigns/:id/cancel ends an open campaign. GET /admin/ads/campaigns lists all campaigns. Both lists accept status pending, approved (scheduled or active) or paused to restrict to unexpired campaigns.
- PATCH /admin/ads/campaigns/:id requires revision from the list, action approve, reject, pause or resume, and a nonblank advertiser-facing reason up to 500 characters. Review the exact title, copy and HTTPS destination. Reject deceptive claims, impersonation, unsafe redirects, illegal offers or requests for sensitive data. Pause if the site changes. Staff decisions are audited. Approval applies only to the free pilot. No payment, audience targeting or chargeable inventory.
- POST /ads/serve once per available feed placement. An empty result is { "ad": null }. Otherwise show ad.label (“Sponsored”) with title, copy and url until expiresAt. Open the link only on deliberate taps. The API selects the least-served eligible campaign, excluding self, blocked relationships and inactive advertisers. A returned placement consumes one of three slots per viewer per UTC day, at most one per advertiser.
- POST /ads/deliveries/:deliveryId/events with event impression once visible, then click on a tap. Receipts belong to the viewer, expire for tracking after 30 minutes or campaign end, and accept each event once. Duplicate acknowledgements return recorded=false. Counts reflect client reports, not independently validated traffic. The API rechecks campaign eligibility. pilot_deliveries rows expire by TTL after 48 hours. pilot_campaigns retains aggregate counters. Neither advertiser nor staff lists expose viewers.
- Account deletion clears owned campaigns, receipts for either party and the member ledger, and removes linked subject IDs and reasons from retained staff logs. Apply model indexes before traffic on a transaction-capable MongoDB deployment.

## 2026-12-14 - Post photos and feed refresh

POST /posts accepts the original JSON or multipart/form-data with content, visibility and optional image. Responses include image dimensions (width and height) when attached. GET /posts/:postId/image requires member authentication. GET /posts/public/:postId/image serves only published public posts. Both return WebP with private, no-store caching.

The member composer accepts one optional still JPEG, PNG or WebP up to 5 MiB and 25 megapixels with a text caption. Photos load near the viewport on the feed and post pages. Foreground refresh for the feed, open post details, likes and replies now runs every 30 minutes. Manual refresh and ten-post scrolling are immediate.

Approved single-server policy (2026-12-14). Mount persistent private storage at uploads/post-images under the backend working directory. Never expose this directory as static content. Sharp validates and re-encodes still images without metadata at up to 1920 pixels per side. Publish immediately with member reporting and staff review. Deletion revokes access and removes the file after the database write. Monitor cleanup failures and reconcile orphaned files after crashes.

Use the same Nest API for both websites and Flutter. The default base is `http://localhost:3000/api/v1`. Set `NEXT_PUBLIC_API_BASE_URL` before starting or building each Next app. Serve browser clients and the API on the same site in production, over HTTPS. Match browser origins exactly in `CORS_ORIGINS`. Use a MongoDB replica set. Production disables automatic indexing, so create and verify the schema indexes before opening writes.

## Session transport

- Send bearer access tokens on protected requests. A 401 permits one coordinated refresh and retry. A 403 means the operation is unavailable for this account. Never retry a destructive request after an ambiguous network failure without reloading state.
- Admin browser clients use `X-Client-Type: browser`, credentials included, `POST /auth/admin/login`, and the default admin cookie scope. Member browsers use `POST /auth/login` or `POST /auth/verify-email` and add `X-Session-Scope: member` for refresh and logout. Send `X-CSRF-Token` from the current scope with those two requests. Access tokens stay in memory.
- Flutter uses `X-Client-Type: mobile` with member login or verification. Store the returned refresh token in OS secure storage. Submit JSON `{"refreshToken":"…"}` to `POST /auth/refresh` or `POST /auth/logout`. Replace the pair after every rotation. Check `GET /auth/me` and `GET /membership/me` before rendering protected actions. A phone needs a reachable HTTPS API hostname. Localhost on a phone refers to the device itself.
- For development inspect `GET /docs-json` and `/docs` under the API base. The API contract in `../plans/architecture/API_DOCUMENTATION.md` covers existing profile, feed, and connection endpoints.

## Public business directory

These unauthenticated routes expose only businesses whose owners explicitly selected public listing. They filter out profiles belonging to missing, inactive, or non-member accounts. No account email, member ID, personal address, postal code, GSTIN, or non-public business contact is returned.

| Method and path | Inputs and behavior |
| --- | --- |
| GET /businesses | Optional q (business name), city, state, industry, category (each up to 80 characters), before (24-character business ID cursor), and limit (1–50, default 20). Returns newest-first items and nextCursor. Search strings are escaped literal text. |
| GET /businesses/:businessId | Read one public business profile by its business-profile ID. Returns contact email/phone only when contactVisibility is public. |
| GET /businesses/:businessId/logo | Serves the image only while the business remains public and its owner account is active. Logos remain outside static uploads. |
| GET /members/me/business-logo | Requires an active member bearer token and serves only that member's private business picture as metadata-free WebP. Returns 404 if absent. Never cache the response. |

Business profile creation accepts one JPEG, PNG or WebP logo up to 5 MiB and 25 megapixels. The server checks decoded bytes instead of trusting the browser's MIME label or file extension, then saves a resized metadata-free WebP in private storage. A valid JPEG named `.png` is accepted; unsupported or corrupt bytes are rejected. Existing logo files remain readable.

The `reviewed` flag only indicates HBN profile-content review; it is not legal identity or tax certification. Business contacts set to `members` remain available only through the authenticated peer profile route, not these public endpoints.

## Member routes

Business profile privacy controls: `PATCH /members/me/business-profile` accepts `visibility=private|members|public` and `contactVisibility=private|members|public` independently. Only `visibility=public` will qualify a business for the planned public directory; contact details must separately be opted into with `contactVisibility=public`. No anonymous public directory endpoint exists yet. Current peer business reads include contact details for `members` and `public` contact visibility. Account email, personal address, postal code and GSTIN remain excluded from peer projections.

Collections below use newest IDs first, `?limit=20&before=<nextCursor>` with a maximum of 50. Stop when nextCursor is null.

| Method and path | Inputs and behavior |
| --- | --- |
| GET /directory | Optional q up to 80 characters. Active visible members only, excluding self and blocks. Returns userId, displayName, headline, following and connection (null, incoming, outgoing or accepted). |
| GET /followers or /following | Private lists for the caller with the same fields and visibility rules as the directory. |
| PUT or DELETE /following/:peer | Follow an active visible member or stop following. Blocking removes both directions. Following does not grant profile, chat or review access. |
| GET /blocks, PUT or DELETE /blocks/:peer | List, block, or unblock. Blocking ends the relationship. Unblocking does not restore it. Public posts remain public. |
| GET /conversations | Latest message ID and unread count per active accepted peer. |
| GET or POST /conversations/:peer/messages | Send a clientId UUID and text up to 2,000 characters. Retry with the same UUID and payload. A conflicting reuse returns 409. |
| PUT /messages/:id/delivered or /read | Recipient only. Reading implies delivery. |
| GET /notifications | Pending connection count, received review count, and up to 50 latest conversation summaries. Use /conversations for further pages. |
| POST or GET /reviews/:subject | One rating (1–5) and text (1–1,000 characters) per accepted peer. GET returns visible reviews, average and count. Reviews do not attest to a purchase. |
| DELETE /reviews/:id | Withdraw your review. The uniqueness record is retained. |
| POST /reports | kind (message, post, comment or review), targetId and reason. Only the recipient may report a direct message and only the subject may report a review. |
| GET or POST /ads/drafts, PUT or DELETE /ads/drafts/:id | Owner-only drafts with title, copy and HTTPS url. No submission, billing or delivery. |

Chat requires the caller's current premium `chat.send` entitlement for inbox, send, history and receipts. Disabled or blocked relationships cannot exchange messages. Client-supplied plan data has no effect.

## Member backend update, 2026-12-17

These additions use the existing bearer token transport for Flutter and the member website. New UI controls require client integration. The server never accepts an owner ID or entitlement from a request body.

| Route relative to /api/v1 | Contract |
| --- | --- |
| GET /auth/sessions | Up to 50 active sessions, newest first, with id, current, expiresAt and a more flag. Rotation changes the session ID. |
| DELETE /auth/sessions/:id | Revoke one of your other sessions or use others for all except this one. Use logout for this session. |
| GET /members/me/export | Private JSON download of registration, terms acceptance and own profile and business fields. Excludes credentials, sessions, files and message history. |
| GET /members/me/stats | Own published post count, visible follower and following counts, points, earned badges and premium badge while the subscription qualifies. |
| GET, PUT, DELETE /members/me/deletion-request | Read, submit or replace a request with reason (1–500 characters), or cancel it. The response includes pending. This does not immediately delete an account. Super admins use GET /admin/deletion-requests with before and limit and the existing audited member deletion action. |
| GET /directory/suggestions | Same projection and paging as directory. Excludes current follows and accepted or pending connections. Both directory routes accept exact city and state filters only with directory.advanced_filters and only for visible locations. |
| GET /posts/author/:id | Use me or a visible member ID. Returns total plus a feed page. Use limit and cursor. |
| PUT or DELETE /posts/:postId/save | Save a published post privately or remove the bookmark. Repeated requests are safe. Member feeds and details include saved. |
| GET /posts/saved | Newest saves first with limit and cursor, excluding removed posts. |
| GET /rankings | period=all or month (current UTC month) and limit 1–50. Order by peer average, then count, then ID. Requires at least three retained peer reviews. Staff reviews, inactive accounts, blocked participants and hidden subjects are excluded. Includes rating badges for this period. |
| GET or PUT /notifications/preferences | Replace all five booleans. messages, connections, reviews default to true. typing and presence default to false. |
| GET /notifications/inbox | Current pending requests, retained reviews and latest unread incoming message per eligible thread. Uses before and limit. Returns id, kind, createdAt and seen without previews. |
| PUT /notifications/seen/:id | Advance the caller's seen marker through an inbox item. Message receipts stay independent. |
| GET or PUT /notifications/devices | Register or renew a token (20–2048 non-space characters) and platform (android, ios or web). Registration expires after 90 days. List returns IDs, platforms and expiration only. |
| DELETE /notifications/devices/:id | Unregister an owned device before sign-out. External push delivery is unconfigured. |

### Chat and reconnect

The WebSocket URL is /api/v1/live. Use WSS in production. Send a text frame containing Bearer followed by a space and the member access token within five seconds. Wait for ready. Existing notifications.changed listeners still work. All commands use version 1 and a unique requestId of 1–64 letters, digits, underscores or hyphens. Wait for the matching acknowledgement before sending another command. Example frames follow.

```json
{"version":1,"requestId":"j1","type":"join","peer":"650000000000000000000001"}
{"version":1,"requestId":"t1","type":"typing","active":true}
{"version":1,"requestId":"s1","type":"send","clientId":"bd5235bf-8c13-4a78-b457-5394eacf44d8","text":"Hello"}
{"version":1,"requestId":"r1","type":"receipt","id":"650000000000000000000002","state":"read"}
{"version":1,"requestId":"l1","type":"leave"}
```

Join one accepted connection per socket. The server rechecks sessions, roles, blocks, connection and chat.send access. Replies are joined, ack, sent, receipt, left or error with an HTTP-style status. Use the same clientId UUID and text on retries, including retries over HTTP. A receipt accepts delivered or read for a message received from the joined peer. Limit socket sends to 30 per member per minute and 40 frames per socket per ten seconds.

Joined peers receive message.created, message.delivered and message.read hints with peer and message ID. Fetch message content via REST. Mutual opt-in enables typing and presence with an active boolean. Presence indicates an open conversation on this server. Clear stale typing locally after inactivity. Live events are best effort on one server. On reconnect or a missed hint, fetch GET /conversations/:peer/messages?after=<lastMessageId> for newer messages in ascending ID order. Follow nextCursor with after until null. Use before for older messages in descending order. Refresh recent history for changes to existing receipts or moderation. Never mix after and before.

Use cursor instead of before for posts, comments and likes. The member site requests ten posts per feed page. GET /posts/feed and GET /posts/:id include likes, comments and the current member's liked state. Member posts and comments include authorName only when a peer's profile is visible. GET /posts/:id/likes is member-only and uses limit and cursor. It returns items with userId and displayName plus nextCursor. Hidden, blocked and inactive profiles are omitted. Totals can exceed the number of listed profiles. GET /posts/public/:id adds aggregate likes and comments only, without viewer state or profile names.

## Staff routes

Admin and super-admin browsers can read `GET /admin/overview?days=7|30|90` and `GET /admin/members?page=1&limit=10&q=&status=all`. The alternate `GET /admin/members/cursor` supports search, status, cursor and limit (10–100). Both omit deleted accounts.

Staff can query GET /admin/businesses with q (up to 100 characters, literal business name or industry), status (all, pending, verified, rejected, not_submitted) and before (the previous nextCursor). The response includes items (up to 15, newest IDs first), nextCursor and counts for each status across the search. Items contain id, name, type, category, industry, status, createdAt and updatedAt. The verification tracker reads this same projection. Profile-only decisions use the separate super-admin /admin/verifications API. The overview includes businessStats.pending. Numbered member search also matches profile display names.

Only a super admin can call `DELETE /admin/members/:memberId`. It revokes access and clears account credentials and personal fields, removes profiles, connections, blocks, drafts, submitted reports, associated reviews and conversations, and redacts authored posts and comments including replies on removed posts. Active subscription snapshots are cancelled. The database retains an anonymized account, history and an audit entry. File cleanup for previously stored private logos and backup retention still need an operational policy.

Super admins can read `GET /admin/reports` and the single reported item at `GET /admin/reports/:id`. Viewing evidence creates an audit record. Resolve once via `PATCH /admin/reports/:id` with action (dismiss or remove) and reason. `GET /admin/audit` returns actor ID, target ID, action and time. Staff lists for reports and audit use the before cursor convention above.

### Admin community and services

GET /admin/overview?days=7|30|90 defaults to 30 days. It returns generatedAt, memberStats, businessStats and memberRegistrations plus messaging, reviews and adDrafts using the corresponding report shapes below. All daily series share the UTC date window ending at generatedAt. engagement.daily counts public posts, membersOnly posts, published comments and retained likes by their own creation dates. Comments and likes must belong to a currently public published post, even if the post predates the window. memberships counts active member accounts with an effective premium plan and access to chat, filters and contacts. Each account contributes at most once to each counter. Plan selection uses the latest period end then creation time among active, in-period subscriptions. Account, business and membership counts are current snapshots. No account IDs, message bodies or ad copy are returned.

Both staff roles can use these read-only GET endpoints with a browser bearer session. For messaging, reviews and ad drafts, days accepts 7, 30 (default) or 90 calendar days through today in UTC. The daily array includes zero days, oldest first.

| Path | Scope |
| --- | --- |
| /admin/messaging | Current sent, delivered and read totals by send date. Reading implies delivery. Removed messages are excluded. No message text or participant IDs. |
| /admin/reviews | Each day has ratings, an array of five counts in one-to-five-star order, excluding withdrawn and removed reviews. These are network totals across retained peer reviews, independent of viewer-specific filters. |
| /admin/ad-drafts | All saved drafts (total), daily creations and how many drafts in each creation cohort were edited later. Excludes deleted drafts. Titles, copy, destinations and owner identities stay private. |
| /admin/posts | Optional literal content search q up to 100 characters. Returns public published items with comment and like counts, matching total, and a separate network-wide membersOnly count. |
| /admin/posts/:id/comments | Published comments on a public published post. Both feed endpoints use before and limit (1–50, default 20), with items and nextCursor. Neither returns author or liker IDs. |
| /admin/members/:id/entitlements | Current membership, subscription state, plan code and version, period end, entitlement keys and accountStatus for a non-deleted member. Uses the member service rules. An inactive account cannot exercise those rights. |

## Verification

Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test -- --runInBand` and `npm run test:integration` in backend. The last command builds the API and starts a temporary loopback MongoDB 8 replica set. First use downloads a platform-specific binary. It uses synthetic accounts and an email stub. Do not use this script as a production seed. Client rendering, device storage, real email, external billing, production indexes, performance under load and hosting require separate validation.

## Super-admin record management

Use a browser session with X-Client-Type set to browser and a super_admin bearer token. The paths below are relative to /api/v1/admin. Creates return 201 and deletes return 200 with the record ID. Duplicate keys return 409. Lists use before and limit (default 20, maximum 50), returning items and nextCursor. Mutations require MongoDB transaction support and record actor, action, target and time in the audit log.

| Method and path | Contract |
| --- | --- |
| POST /members | Supply firstName, lastName (1-60 characters each) and email. Creates a pending member without sending an invitation or accepting terms. The owner registers normally with the same email, supplies their own details and verifies the code. Resend requires completed registration. |
| POST /posts | Supply content (1-3000 characters). Publishes a public staff post. |
| DELETE /posts/:id | Redacts a published public post and its published comments and removes its likes. |
| POST /posts/:id/comments | Supply content (1-2000 characters) on a published public post. |
| DELETE /posts/:id/comments/:reply | Redacts the matching published comment on that public post. |
| GET /reviews/records | Lists retained reviews with id, subjectId, rating, staffAuthored and createdAt. |
| GET /reviews/records/:id | Returns text after logging a review.viewed event. |
| POST /members/:id/reviews | Active member only. Supply integer rating (1-5) and text (1-1000 characters). One staff review per actor and subject, including after removal. |
| DELETE /reviews/records/:id | Removes the text and sets removedAt. |
| GET or POST /ad-drafts/mine | Lists the caller's drafts or creates one with title (1-100), copy (1-500) and HTTPS url (up to 2048 characters). No publication. |
| DELETE /ad-drafts/mine/:id | Deletes only the caller's own draft. |

Member and public clients should display the HBN staff label when staffAuthored is true. Staff post and comment responses use the reserved authorId string hbn, which has no member profile. Staff reviews appear in visible review lists, while count, average and staff rating charts cover peer reviews only.
## Payment receipt and membership notices (2026-12-31)

`GET /commerce/payments/:id/receipt` requires a member access token and checks payment ownership and completed status before returning `application/pdf`, attachment disposition and `private, no-store`. Browser and mobile clients should treat the returned bytes as the authoritative payment receipt; it is explicitly not a GST tax invoice. `GET/PATCH /admin/commerce/settings` is super-admin browser only and includes optional `supplierLegalName`, `supplierAddress`, `supplierGstin`, and `supplierSac`. The public catalog excludes these fields. Taxable checkout remains unavailable until all four supplier fields are set; provider credentials and the admin checkout switch are also required. New payment orders snapshot supplier fields; existing orders are not rewritten. `GET /notifications/inbox` may include `membership-renewal-week`, `membership-renewal-day`, or `membership-expired` with a title, timestamp and seen state. These in-app notices are created on inbox read, once per subscription period; old-period notices are hidden after renewal. No external message or automatic payment is sent.
