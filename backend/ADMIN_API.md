# Admin API coverage

All paths use /api/v1. Send the staff bearer and X-Client-Type browser. Session refresh and logout also require the HttpOnly cookie and X-CSRF-Token. GET /admin/capabilities reports controls available to the current role. Authorization is enforced on every endpoint.

| Area | Routes |
|---|---|
| Authentication | /auth/admin/login, /auth/admin/me, /auth/admin/csrf, /auth/refresh, /auth/logout |
| Dashboard | GET /admin/overview, /admin/messaging, /admin/reviews, /admin/ad-drafts |
| Members | GET /admin/members, /admin/members/cursor, /admin/members/:id, /admin/members/:id/entitlements; POST /admin/members; DELETE /admin/members/:id |
| Access | GET /admin/staff, /admin/accounts/:id/sessions; PATCH /admin/accounts/:id/status; POST /admin/accounts/:id/revoke-sessions |
| Businesses | GET /admin/businesses, /admin/verifications; PATCH /admin/verifications/:reviewId |
| Posts | GET/POST /admin/posts; DELETE /admin/posts/:id; GET/POST /admin/posts/:id/comments; DELETE /admin/posts/:id/comments/:reply |
| Reviews | GET /admin/reviews/records, /admin/reviews/records/:id; POST /admin/members/:id/reviews; DELETE /admin/reviews/records/:id |
| Advertising | GET/POST /admin/ad-drafts/mine; DELETE /admin/ad-drafts/mine/:id; GET /admin/ads/campaigns; PATCH /admin/ads/campaigns/:id |
| Moderation | GET /admin/reports, /admin/reports/:id; PATCH /admin/reports/:id; GET /admin/deletion-requests, /admin/audit |

See CLIENTS.md for existing route payloads, limits and privacy projections.

## Account controls added 2026-12-18

The access routes and member detail require super_admin. Staff directory includes staff email, role, status and creation date. Session list exposes only ID and expiry. Both lists accept before and limit through the existing cursor contract.

PATCH status takes status active or suspended and a nonblank reason up to 500 characters. It applies only to existing active or suspended member/admin accounts. It cannot verify pending registrations, modify roles or change super-admin accounts. Identical status is an idempotent no-op. Each actual transition revokes all sessions and records the reason transactionally. Reactivation requires a fresh login.

POST revoke-sessions takes the same reason and revokes all target sessions. Self-service uses the existing own-session controls. Member details expose masked email, account status, display name, visibility and a business summary. Private contact fields remain excluded.

Staff creation and super-admin provisioning continue through the existing bootstrap procedure. There is no role promotion endpoint or billing mutation. Client UI wiring, production rollout and load testing remain separate work.

