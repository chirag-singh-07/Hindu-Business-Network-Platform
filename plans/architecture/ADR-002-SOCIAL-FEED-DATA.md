# ADR-002 — Social feed initial data and visibility model

- **Status:** Accepted for the initial Phase 04 backend slice
- **Date:** 2026-12-10

## Context

The product requirements call for public posts, member interactions, comments, and media. The repo has member bearer auth and profile ownership but no media provider or documented abuse/reporting workflow. A first slice should be useful without committing to those unsettled integrations.

## Decisions

1. Store posts, comments, and post likes in separate MongoDB collections. Comments/reactions can grow independently and must remain pageable.
2. Start with text-only content, limited to 3,000 characters per post and 2,000 per comment. Visibility is `public` or `members`; anonymous reads only return public published content.
3. Derive author identity from member access-token claims. Use member-role guards for writes and member-only reads. Return not-found for inaccessible or deleted content.
4. Use opaque keyset cursors over `(createdAt, _id)` with bounded page sizes; avoid offset pagination on an expanding feed.
5. Soft-delete posts/comments. Enforce post likes with a unique `(postId, userId)` index and make like writes idempotent.
6. Defer media uploads, moderation/reporting, feed ranking, notifications, and write counters until their storage, abuse, and load requirements are agreed.

## Consequences

The API can serve public text posts and authenticated member interactions now. It does not yet meet media, moderation, reporting, connection ranking, or client integration requirements for Phase 04 completion. MongoDB remains the system of record; no live profile/post data was written during implementation.
