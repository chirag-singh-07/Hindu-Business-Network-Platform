# Phase 04 — SOCIAL NETWORKING

## 2026-12-21 Flutter author pictures

Flutter feed post bylines now request the author’s business picture through the protected member-logo endpoint, with a bounded session cache and icon fallback. The composer uses the owner picture too. No post API, social visibility, reaction or pagination rules changed. Dart analysis, all 56 mobile tests and Android debug build passed; a physical-device visual check remains open.


## 2026-12-20 fictional feed showcase

Published twenty member-only demo posts through the live authenticated image-upload API using the ten fictional demo accounts. Each has a generated test image, a marked demo caption, one marked demo comment and two demo likes. Live MongoDB checks found all 20 private WebP files, 20 published posts from ten authors, 20 comments and 40 reactions. The member feed returned the posts in two ten-item pages, a protected image returned WebP 200, and public feed returned no demo posts. The import is guarded and repeatable; the only credential source is an ignored private text file. This is synthetic test activity, not genuine engagement.

## 2026-12-17 - Shared API

Saved posts persist per owner. Author feeds support me or a visible, active and unblocked member, with a total and cursor. See [client contracts](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-14 - Flutter live feed

Mobile feed and directory now use member bearer requests with coordinated refresh. Home loads ten posts at a time. Composer defaults to members only and supports one captioned gallery photo. Reactions, visible liker lists and comments use the production contract. Bookmarks are session-only and My posts filters loaded pages. Flutter analysis, 11 tests, Android debug build, 10 backend social tests and isolated MongoDB integration passed including WebP, audience, counts and cursor checks. Production public feed returned an empty page and the unauthenticated member route returned 401. No production writes. Next verify picker and signed-in cross-client activity on a device. iOS build requires macOS.


## 2026-12-14 - Post images and 30-minute feed refresh

The member composer publishes one optional JPEG, PNG or WebP with a text caption. The approved policy allows 5 MiB and 25 megapixels. Images load on the feed and shared pages with post visibility enforced by the API. Foreground feed, post, likes and comments checks now run every 30 minutes. Manual refresh and ten-post scrolling remain immediate.

Keep backend/uploads/post-images on private persistent disk for this single-server deployment. See backend/CLIENTS.md for the approved review and cleanup policy. Typecheck, lint and builds passed for the API and member site. All 35 unit tests and the isolated integration suite passed, including validation, metadata removal, public and private reads and deletion. No real account changes or staff bootstrap were needed. Chrome at 360 px published a synthetic PNG, verified its rendered width on the feed and public and member detail pages, and deleted it with an isolated test account.


## 2026-12-14 - Infinite member feed and shared posts

Member post and comment bylines and the new GET /posts/:postId/likes endpoint respect member profile visibility, active accounts and blocks in either direction. Public post detail includes totals without liker names or viewer state. Apply the post_reactions compound index (postId ascending, createdAt and _id descending) before production rollout.

Integration coverage includes a concurrent insert during cursor paging, cross-role and block checks, private likes, public count projections and deleted posts.

## 2026-12-14 - Member feed

Authenticated pages now include grouped like and published comment counts and the viewer's reaction. The isolated API suite and member browser flow covered engagement. Post image publishing remains deferred.

## 2026-12-14 backend progress
Members may report posts and comments. Super admins may remove or dismiss a reported item with a reason. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress (initial backend text-feed slice). **Depends on:** Phase 02 member auth; Phase 03 member identity/profile slice.

## Objective
Deliver the approved scope for SOCIAL NETWORKING. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Confirm the initial text-feed scope and existing member-auth dependency.
- [x] Record the separate collections, visibility, soft-delete, cursor, and deferral decisions in ADR-002.
- [x] Implement backend posts, public/member feeds, comments, likes, and owner-derived writes.
- [x] Update API, database, feature, README, and AI handoff documentation.
- [x] Backend typecheck, lint, and production build.
- [x] Replace the Windows-fragile Nest CLI watch process killer with a watcher that safely handles an already-exited app process.
- [x] Review owner authorization, public visibility, soft-delete filters, and pagination cursor failure cases.
- [x] Reject non-canonical or malformed pagination cursors before database queries; add tests for malformed Base64URL, invalid/normalized timestamps, ObjectIds, and extra segments.
- [x] Add service tests for owner-scoped edits/deletes and public post visibility.
- [ ] Define media storage/scanning/deletion and reporting/moderation policies.
- [ ] Implement clients, media, moderation, notifications, and load-specific feed aggregation.
- [x] Add a member-site feed UI preview with text and local image composition; posting is not wired to the backend.

## Files/modules
`backend/src/modules/social/` (controller, service, member guard, DTOs, schemas); `backend/src/app.module.ts`; `member-website/components/member/member-workspace.tsx` and `/member` routes; backend and root READMEs; `plans/features/SOCIAL_FEED.md`; `plans/architecture/ADR-002-SOCIAL-FEED-DATA.md`; API/database docs; status, roadmap, changelog, AGENTS, and this checkpoint.

## Data and API changes
Added `posts`, `comments`, and `post_reactions` schemas with timestamps, explicit collections and feed/comment cursor indexes. Reactions have a unique `(postId,userId)` index. No existing user/profile backfill or migration is needed; author IDs refer to existing user ObjectIds. Added anonymous public reads, authenticated member feeds and interactions under `/api/v1/posts`; exact routes and access rules are in `plans/features/SOCIAL_FEED.md`. No live database writes were performed.

## Verification and completion criteria
- [x] Backend typecheck and lint pass.
- [x] Backend production build passes.
- [x] Jest passes: 3 suites, 17 tests.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
Phase 03's previously recorded MongoDB ping failed with `ECONNREFUSED`; end-to-end runtime readiness and persistence remain unverified. The Windows dev watcher was exercised through a source rebuild and remained alive without the Nest CLI `taskkill` crash. The member website currently provides a UI preview only: it does not fetch the feed or publish posts. Media, reports/moderation, notifications, and production client integration remain deferred pending storage and operational policies. Feed responses omit display names and contact data; clients can resolve member profiles using existing visibility-filtered endpoints. No live writes were performed.

## Next phase dependency
Next: decide the media and reporting/moderation policies. Keep Phase 03 profile privacy and MongoDB readiness gates visible; Phase 04 does not close them. This phase remains incomplete until media/moderation and client requirements are completed or explicitly descoped.
