# Phase 04 — Social Feed

Members can save or unsave published posts and read a private saved feed. Author pages include totals and require self or a currently active, visible, unblocked profile. Public responses omit bookmark state. See the [client contract](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-14 - Post photos and feed refresh

The member composer accepts one optional still JPEG, PNG or WebP up to 5 MiB and 25 megapixels with a text caption. Photos load near the viewport on the feed and post pages. Foreground refresh for the feed, open post details, likes and replies now runs every 30 minutes. Manual refresh and ten-post scrolling are immediate.

POST /posts accepts the original JSON or multipart/form-data with content, visibility and optional image. Responses include image dimensions (width and height) when attached. GET /posts/:postId/image requires member authentication. GET /posts/public/:postId/image serves only published public posts. Both return WebP with private, no-store caching.

## Member engagement

GET /posts/feed and GET /posts/:id include likes, comments and the current member's liked state. Member posts and comments include authorName only when a peer's profile is visible. GET /posts/:id/likes is member-only and uses limit and cursor. It returns items with userId and displayName plus nextCursor. Hidden, blocked and inactive profiles are omitted. Totals can exceed the number of listed profiles. GET /posts/public/:id adds aggregate likes and comments only, without viewer state or profile names.

## Staff posts and comments, 2026-12-14

Separate browser-only super-admin routes publish and remove content on public threads. Display staffAuthored content as HBN staff and skip member profile links for the reserved authorId hbn. See [admin management](../../backend/CLIENTS.md#super-admin-record-management).

## Initial backend scope

This slice implements text posts, public/member feeds, comments, and one like per member per post. All write ownership is derived from the authenticated member token. Notification fan-out remains deferred.

## Routes (base `/api/v1`)

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/posts/public` | Public | Cursor-paginated public posts. |
| GET | `/posts/public/:postId` | Public | Read one published public post. |
| GET | `/posts/public/:postId/comments` | Public | Cursor-paginated comments on a public post. |
| GET | `/posts/feed` | Member | Cursor-paginated public and member-only posts. |
| POST | `/posts` | Member | Create a text post with `public` or `members` visibility. |
| GET | `/posts/:postId` | Member | Read a published post visible to members. |
| PATCH/DELETE | `/posts/:postId` | Owner | Edit or soft-delete an owned post. |
| GET/POST | `/posts/:postId/comments` | Member | Read visible comments or add a comment. |
| PATCH/DELETE | `/posts/comments/:commentId` | Owner | Edit or soft-delete an owned comment. |
| GET | `/posts/:postId/likes` | Member | List visible profiles that liked this published post. |
| POST/DELETE | `/posts/:postId/reaction` | Member | Idempotently like or unlike a visible post. |

Paginated responses have `{ items, nextCursor }`. Cursors sort by `(createdAt DESC, _id DESC)` and are opaque to clients. The server accepts only canonical Base64URL cursors containing an exact ISO-8601 timestamp and a 24-character ObjectId; malformed, non-canonical, or normalized date values return `400 Invalid pagination cursor`. Pages are bounded to 1–50 items. API responses are explicit projections and never include user email, credentials, raw Mongo documents, or arbitrary client-supplied ownership fields.

## Data and access rules

- `posts`, `comments`, and `post_reactions` are separate collections; comments and reactions are not embedded in posts.
- Posts and comments are soft-deleted. Reads exclude deleted records; delete operations only match the requesting author's IDs.
- Anonymous reads are limited to published public posts and their comments. Member feeds include both public and member-only posts. All writes and member-only reads require a member-role bearer token.
- Unique `(postId, userId)` reaction index prevents duplicate likes. There is one `like` reaction type in this first slice.
- Engagement totals are aggregated from retained reactions and published comments on demand. No counters are stored on posts.

## Deferred decisions

Approved single-server policy (2026-12-14). Mount persistent private storage at uploads/post-images under the backend working directory. Never expose this directory as static content. Sharp validates and re-encodes still images without metadata at up to 1920 pixels per side. Publish immediately with member reporting and staff review. Deletion revokes access and removes the file after the database write. Monitor cleanup failures and reconcile orphaned files after crashes. Member reporting and staff review are available. Connection-aware ranking, saves and mobile UI remain open.
