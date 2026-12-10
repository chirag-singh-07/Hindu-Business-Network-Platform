# API Documentation — Initial Contract
Base `/api/v1`; JSON, OpenAPI, stable error code/message/request ID, cursor pagination. Request/response DTOs are separate from Mongoose documents. Never return raw Mongo documents or allow client-supplied query operators.

Implemented auth routes: `POST /auth/register`, `/auth/verify-email`, `/auth/verify-email/resend`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/password/forgot`, `/auth/password/reset`, `/auth/password/change`; `GET /auth/me`. Password-change and `/auth/me` require an access bearer token. Browser refresh/logout use HttpOnly refresh and CSRF cookies when `X-Client-Type: browser` is sent. Mobile clients receive token pairs in JSON. See `../backend/AUTHENTICATION.md` for details.

Admin auth routes: `POST /auth/admin/login` checks active `admin`/`super_admin` credentials and creates a browser session directly; `GET /auth/admin/csrf` refreshes the CSRF token; `GET /auth/admin/me` requires a valid admin or super-admin access token (`AuthGuard` + `AdminRoleGuard`). Admin authentication endpoints require `X-Client-Type: browser` and use the HttpOnly refresh cookie and CSRF validation on refresh/logout.

Implemented Phase 03 profile routes (all require an active member access token): `GET/POST/PATCH /members/me/profile`; `GET /members/:userId/profile`; `GET/POST/PATCH /members/me/business-profile`; `GET /members/:userId/business-profile`. Ownership is token-derived; other-member routes return safe, visibility-filtered projections. See `../features/MEMBER_PROFILES.md`.

Phase 06 initial membership routes: public `GET /membership/plans` lists the Free baseline and active configured plans; member-only `GET /membership/me` returns the token owner's effective tier and premium entitlements. No purchase or subscription mutation route is implemented. See `../features/MEMBERSHIP.md` and `ADR-004-MEMBERSHIP-ENTITLEMENTS.md`.

Planned modules/routes: directory/filter/recommendations; posts/comments/reactions/saves/reports; connection request/accept/reject/withdraw/remove/list; plans/checkout/subscription/cancel/provider webhook; conversations/messages/receipts/block/report; reviews/leaderboards/badges; ad draft/submit/pause/performance and admin decisions; notifications/preferences/devices; scoped admin moderation, plans, audit and privacy requests.

Enforce role, ownership, state, visibility, connection, entitlement and account status server-side. Use idempotency for financial/campaign/message writes, bounded inputs, allowlisted filters/sorts, rate limits and audit records. Use projections to avoid reading/serializing unnecessary PII. Responses omit private contacts, GSTIN, hidden profile attributes, message content, provider secrets and moderation data unless policy authorizes access.

WebSocket events: client join/send/read/typing; server created/delivered/read/presence/typing/error. Include version and IDs/timestamps. Every event reauthorizes. Reconnect fetches durable data by cursor; presence/typing are ephemeral and privacy controlled. Breaking contracts are versioned; generate typed clients and contract tests.
