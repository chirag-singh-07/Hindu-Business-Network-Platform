# Database Documentation — MongoDB Logical Model

## Member service notices

`member_notices` stores an owner-derived member ID, kind, related event or
learning submission ID, short title, and creation time. A unique
`(ownerId, kind, relatedId)` index prevents duplicate decisions from creating
the same notice, and `(ownerId, _id)` supports the existing activity inbox
cursor. Event cancellation inserts one notice per active/attended RSVP within
the cancellation transaction. Education staff decisions insert a notice in
the same transaction as their status and credit change. Notice IDs reflect
the decision time, so the inbox's existing seen-through cursor remains valid.

## Education submissions

`education_submissions` stores owner-derived member ID, a unique
`(ownerId, clientId)` retry key, course title/date/hours, optional HTTPS proof
URL, pending/approved/rejected status, staff review metadata and status
history. Indexes support member and staff cursor lists. Only approved hours
contribute to the member's internal credit total; a staff rejection of an
approved record reverses that total without deleting the review trail.

## Open city groups and events, 2026-12-28

`city_groups` has a unique public slug, location, description, staff creator
and active/paused status. `city_group_memberships` has a unique group/member
pair with joined/left state; membership is open across cities.
`city_group_events` stores staff-owned drafts and published/cancelled events,
venue, dates, capacity and an RSVP counter. `city_group_event_rsvps` has a
unique event/member pair, going/cancelled/attended status and staff check-in
metadata. RSVP/cancellation and counter changes use replica-set transactions;
the event counter is conditioned on capacity. Production indexes are applied
by `backend/scripts/production-indexes.cjs` before traffic.

## Member networking activity, 2026-12-28

`business_leads` stores sender and recipient member IDs, a bounded opportunity
summary with no dedicated third-party contact field, current status, and
append-only status history. A unique sender/clientId index makes retries safe;
participant and status indexes support bounded pages. Staff flag fields are
excluded from normal reads. `one_to_one_meetings` stores two connected member
IDs, topic, date, confirmation state and history; initiator/clientId is unique.
`closed_business_records` stores the won lead ID, seller and referrer IDs,
private pre-tax INR amount in minor units, confirmation/reversal state, and
history. Seller/clientId is unique; a partial unique leadId/active index
allows one live proposal per lead and a new proposal after reversal. Staff
flag fields are excluded from normal reads. Only confirmed records enter
private seller totals. Production indexes are created by
`backend/scripts/production-indexes.cjs` before traffic.

## Commerce and business exchange, 2026-12-20

`payment_orders` holds immutable price/tax/refund snapshots, provider IDs, status and the optional applied referral credit amount/ID. `referral_credits` has a unique referredUserId, referrerId, source paid order, maturity date and pending/reserved/redeemed/revoked state. `commerce_webhook_events` records processed provider event IDs for idempotent captured-payment handling. `business_requirements` stores member-owned text listings with pending/approved/rejected/closed moderation state. `business_requirement_responses` stores one private response per member/requirement; its pair has a unique index. Public requirement projections exclude account references and response content. All collections need production indexes through `backend/scripts/production-indexes.cjs` before traffic.

## Member API storage, 2026-12-17

- `saved_posts` has a unique userId and postId pair, an owner and creation cursor index and a postId cleanup index. Published posts are joined on read.
- `notification_preferences` has one record per owner and a monotonic seenThrough ObjectId. Current inbox entries come from connections, reviews and messages.
- `device_tokens` uses unique tokens, an owner index and a TTL index on expiresAt. Tokens are excluded from normal reads. Protect this collection and backups as private data.
- `deletion_requests` stores one pending request and reason per owner. Cancellation removes it. The admin deletion transaction clears these four types of member data, including bookmarks on the deleted member's posts.
- Run the production index preparation script before rollout. Existing users use default preferences and empty lists without backfill.

## Direct referrals, 2026-12-19

`users` stores a unique sparse `referralCode` and optional `referredBy` member ObjectId. Both fields are excluded by default from document projections. The referral dashboard selects the code only for its owner and returns aggregate verified registration and credit counts. New accounts get a code at registration; older accounts receive one on first dashboard access. The indexes are declared on the user schema and included by the production index preparation script.

## 2026-12-14 - Post photos and feed refresh

Posts may contain immutable image dimensions. The WebP file uses the post ObjectId as its basename. Approved single-server policy (2026-12-14). Mount persistent private storage at uploads/post-images under the backend working directory. Never expose this directory as static content. Sharp validates and re-encodes still images without metadata at up to 1920 pixels per side. Publish immediately with member reporting and staff review. Deletion revokes access and removes the file after the database write. Monitor cleanup failures and reconcile orphaned files after crashes.

## Reaction paging

The post_reactions collection adds the compound index {postId: 1, createdAt: -1, _id: -1} for descending cursor paging. Keep the existing unique postId and userId index. Apply the new index before production rollout.

## Member follows

member_follows stores owner and peer ObjectIds with timestamps. Enforce the unique owner/peer pair and indexes on owner/_id and peer/_id before production writes. Blocks and account deletion remove both directions. No member profile or contact data is copied.

## Admin record changes, 2026-12-14

Posts, comments and reviews use an immutable staffAuthored boolean. Missing values mean peer content. Author references remain internal for staff. Removed reviews keep their unique author and subject key. Admin-created pending users have a random unusable password hash and no terms record or code until registration. Ad drafts retain owner isolation. Audit events cover member creation, post/comment/review/draft additions and deletions and reading review text. Mutations and their audit records commit together.

## Community collections, 2026-12-14
The community schemas implement messages (unique sender/clientId, delivery/read dates), member_blocks (unique owner/peer), reviews (unique author/subject), content_reports (unique reporter/target/kind) and owner-scoped ad_drafts. User status deleted retains a tombstone. Audit entries record report evidence reads, decisions and member deletions. Report decisions and member deletion require replica-set transactions. Apply indexes from the schemas before production writes because autoIndex is disabled in production.

MongoDB is the system of record. Use Mongoose schemas with explicit collection names, validators, timestamps, projections and reviewed indexes. This is a logical collection model, not a fixed implementation.

## Collections
- `users`: normalized email/phone, credentials/provider refs, status and timestamps; unique sparse indexes for optional normalized identities.
- `auth_sessions`: user ID, hashed refresh token, device metadata and expiry/revocation; TTL index only where retention policy permits.
- `admin_audit_logs`: staff actor ID, target ID, action and timestamp for high-impact administrative operations; the initial member-deletion event contains no member email or other personal data.
- `roles` / `user_roles`: server-managed staff permission assignments.
- `member_profiles` (Phase 03): unique user ID, owner-only full name, phone, street address and postal code, display name, headline, bio, coarse city/state/country location, profile visibility, location visibility, and timestamps. Sensitive personal fields are excluded by default and never enter peer projections.
- `business_profiles` (Phase 03): unique owner ID, name/type, category/industry, description, website, bounded products/services, coarse location, owner-only street address/postal code/contact/GSTIN fields, server-generated logo filename, staff-controlled verification status, and timestamps. Index `{ visibility: 1, _id: -1 }` supports the public opt-in directory cursor. Logo bytes are stored privately in ignored `backend/uploads/business-logos/`, not in MongoDB or public static storage; only the guarded public logo endpoint serves them for currently public profiles; other media/documents remain deferred.
- `business_media`, `business_documents`: object key, classification, processing state and owner.
- `membership_plans` (Phase 06 initial slice): versioned entitlements, price/currency/interval/status; `subscriptions`: user, immutable plan/price/entitlement snapshot, status, period dates, and optional provider reference. Checkout and provider event collections remain future work.
- `payment_orders`, `payment_transactions`, `payment_webhook_events`, `refunds`: provider references, unique event IDs, amount/currency/state and audit metadata; never store payment secrets/card data.
- `posts` (Phase 04 initial slice): author, bounded text, public/member visibility, published/deleted state, timestamps; indexed by status/visibility/cursor, status/cursor, and author/cursor.
- `comments` (Phase 04 initial slice): post/author IDs, bounded text, published/deleted state, timestamps; indexed by post/status/cursor and author/cursor.
- `post_reactions` (Phase 04 initial slice): post/user IDs and creation time; unique post/user index makes likes idempotent. Do not embed unbounded comments/reactions in a post.
- `connections` (Phase 05 initial slice): canonical member pair, requester, state and lifecycle timestamps; unique pair index prevents duplicates, with per-side/state/cursor indexes for bounded lists. Terminal pair state is reused on a later request; immutable history is deferred.
- Future `post_media`, `comment_reactions`, `saved_posts`, and `content_reports` use cursor indexes and remain deferred.
- `conversations`, `messages`, `message_receipts`, `member_blocks`: separate unbounded messages; index by conversation/time and unique client message ID per sender.
- `reviews`, `points_rules`, `points_ledger`, `badges`, `badge_rules`, `member_badges`: append-only/deduplicated ledger and versioned award history.
- `ad_campaigns`, `ad_creatives`, `ad_reviews`, `ad_events`, `ad_billing`: explicit transitions and deduplicated events; high-volume events remain separate or are aggregated by policy.
- `notifications`, `notification_preferences`, `device_tokens`, `consents`, `privacy_requests`, `data_exports`, `deletion_jobs`, `audit_events`, `moderation_cases`, `outbox_events`.

## Integrity and data shape
ObjectIds are internal references; API DTOs expose stable string IDs and never raw Mongo documents. MongoDB has no relational foreign keys, so services/jobs enforce ownership, existence and deletion behavior. Add unique indexes for normalized identity, connection pair, provider event ID, ledger idempotency source and per-sender message ID. Version schema changes and backfills. Embed bounded data that shares parent access/lifecycle; keep independently paginated or unbounded data in separate collections.

## Transactions, indexes and retention
Use transactions only for multi-document invariants and only on replica-set deployments. External payment side effects still require idempotency and reconciliation. Local Compose starts a single-node replica set. Index discovery queries for supported filters/sorts, feeds by visibility/cursor, connections by pair/state, messages by conversation/time, subscriptions by user/state/end, campaigns by state/schedule, and audit by actor/time. Do not TTL records that need legal/audit retention. Define privacy retention, deletion/anonymization, backup, restore and change-stream resume policy before production.
