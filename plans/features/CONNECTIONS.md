# Connections — Initial Backend Slice

## Following

One-way follows are stored separately. They do not satisfy connection requirements for chat or reviews. New follows require a visible active target. Both lists respect blocks and current visibility. Blocking or deleting an account removes related follows.

All routes use the `/api/v1` base and require a member bearer token. Connection ownership is derived from token claims; request DTOs accept only the target account ID.

## Routes

| Method | Route | Purpose |
|---|---|---|
| POST | `/connections/requests` | Request a connection with a visible member profile. |
| GET | `/connections/requests?direction=incoming\|outgoing` | List pending incoming or outgoing requests. |
| POST | `/connections/:connectionId/accept` | Accept a request addressed to the signed-in member. |
| POST | `/connections/:connectionId/reject` | Reject a request addressed to the signed-in member. |
| DELETE | `/connections/:connectionId/request` | Withdraw the signed-in member's pending request. |
| GET | `/connections` | List accepted connections. |
| DELETE | `/connections/:connectionId` | Remove an accepted connection from either side. |

List routes return `{ items, nextCursor }` with a 1–50 item limit and opaque keyset cursor. The server accepts only canonical Base64URL cursors containing an exact ISO-8601 timestamp and 24-character ObjectId; malformed or non-canonical values return `400 Invalid pagination cursor`. Responses contain connection IDs, the other member's account ID, current status, and lifecycle timestamps. They do not include profile/contact data; clients use the visibility-filtered member profile routes.

## State and access rules

- One document represents a canonical member pair; `memberAId` and `memberBId` are sorted ObjectIds protected by a unique index.
- A request starts `pending`. Only its recipient may accept/reject it; only its requester may withdraw it. Either participant may remove an `accepted` connection.
- Terminal states are `rejected`, `withdrawn`, and `removed`. A later request reuses the pair record and resets current request timestamps. The API exposes current relationship state, not an immutable action history.
- A member must have a profile before requesting a connection. The target must be an active member with a `members`-visible profile; suspended, pending, private, or missing targets return the same not-found response. Self-requests are invalid.
- Repeated pending requests and requests for an accepted pair conflict. MongoDB's unique pair index handles concurrent create races.
- Directory/search, recommendations, mutual connections, blocking/reporting, connection-aware contact sharing, notifications, and immutable relationship audit history are not implemented. Search/filter and privacy behavior remain subject to the Phase 03 profile privacy review.

## Outstanding decisions

Confirm directory eligibility and filters, profile discoverability, block/report behavior, retention of terminal relationship states, and whether connection/contact capabilities have plan entitlements before expanding the module or shipping clients.
