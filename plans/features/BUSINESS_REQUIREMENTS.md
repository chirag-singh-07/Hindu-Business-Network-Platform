# Business requirements and exchange

Members can create text-only buy requirements, sell offers, and supplier requirements. New records start `pending`; staff approve them before visitors can see them. A member can close their own record. Staff can approve or reject a pending record with a recorded staff ID, timestamp and reason. Rejected and closed records do not appear publicly.

Anonymous `GET /api/v1/requirements/public` supports kind and keyset `before` paging (20 records). `GET /api/v1/requirements/public/:id` returns one approved record. Public reads recheck that the owner is an active member. The projection contains title, description, kind, city, state and timestamps, but no owner account ID, email, phone or response content. The detail URL is shareable at `/requirements/:id` on the landing site.

Active member bearer routes: `GET /requirements/mine`, `POST /requirements`, `PATCH /requirements/:id/close`, `POST /requirements/:id/responses`, `GET /requirements/:id/responses`. Ownership comes from the token. One response per member per requirement; the owner cannot respond to their own requirement. Responses are private to the requirement owner, who sees the responder ID to open their member profile. A public visitor must register or sign in to respond. There is no direct contact disclosure, file upload or automatic message thread. Staff browser routes `GET /admin/requirements` and `POST /admin/requirements/:id/review` require an admin bearer token and `X-Client-Type: browser`.

Production indexes must be created with `backend/scripts/production-indexes.cjs` before traffic. Test pending/approved/closed visibility, owner and responder access, moderation races, mobile layouts and real database behavior before rollout.
