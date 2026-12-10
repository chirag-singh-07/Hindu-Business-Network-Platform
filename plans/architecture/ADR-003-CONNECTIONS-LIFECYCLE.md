# ADR-003 — Initial Connection Lifecycle

**Status:** Adopted for the Phase 05 backend slice. **Date:** 2026-12-10.

## Context

The product requirements and API contract include member connections and request/accept/reject/withdraw/remove operations. Directory rules, moderation, blocking, retention, and premium entitlements are not yet defined.

## Decision

- Store one `connections` document per canonical pair of member ObjectIds, enforced by a unique compound index.
- Model the current relationship as `pending`, `accepted`, `rejected`, `withdrawn`, or `removed`, with requester and request/response timestamps.
- Permit only the recipient to accept/reject, the requester to withdraw, and either participant to remove an accepted connection.
- Reuse a terminal pair record when a new request is made; this is current state, not an append-only audit history.
- Require both members to have visible member profiles for a request, derive the actor from the authenticated token, and return no profile/contact fields from connection endpoints.
- Defer directory search, mutuals/recommendations, block/report, contact-sharing changes, and client integration pending policy and privacy review.

## Consequences

The compound unique index prevents duplicate pairs and supports race-safe request creation. Reusing a record limits historical lifecycle detail; immutable audit retention needs a separate decision. Directory discoverability and profile/contact privacy remain controlled by Phase 03 policies and are not expanded here.
