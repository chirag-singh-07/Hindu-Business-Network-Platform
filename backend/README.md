[VPS installation, updates and rollback](../VPS-DEPLOYMENT.txt)

# Backend

## Networking acceptance check

Run `npm run test:networking-integration` for a disposable MongoDB replica-set
HTTP check of business leads, member meeting and deal decisions, city event
capacity/cancellation notices, and staff-reviewed learning credits. It uses
synthetic accounts and does not touch the configured VPS database. It does not
replace signed-in browser and phone acceptance after rollout.

## Checkout and business exchange

Razorpay test credentials belong only in the untracked backend `.env` (or the
server's private environment). The member website and Flutter app receive the
publishable key ID from the backend's pending checkout response; neither client
needs a separate Razorpay environment variable. Keep the secret key and webhook
secret off all frontends. A key ID and secret alone do not enable checkout: add
the matching webhook secret and configure the Razorpay dashboard webhook before
the super admin enables the checkout switch. Never use test keys for live charges.

Checkout stays disabled until the server has `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`, the webhook is configured at `/api/v1/commerce/webhook`, a test payment is reconciled end to end, and a super admin enables checkout. Configure webhook events `payment.captured` and `order.paid`. Secrets stay on the server. Run `node scripts/production-indexes.cjs` against transaction-capable MongoDB before rollout. `npm run test:commerce-integration` exercises captured membership and credit accounting with an isolated fake provider. The billing UI currently downloads a payment record, not a final tax invoice. Business requirements use staff review before public display. See `CLIENTS.md` and `plans/features/BUSINESS_REQUIREMENTS.md`.

The [member policy contracts](CLIENTS.md#member-policies-and-apis) cover score reconciliation, business profile review and the free sponsored pilot. These workflows require a transaction-capable MongoDB deployment and the model indexes from scripts/production-indexes.cjs before traffic. Check for legacy string IDs in profile collections before rollout. The schemas now explicitly cast profile and audit references to MongoDB ObjectIds. Run npm run test:integration for isolated coverage.

See the [December 17 API additions](CLIENTS.md#member-backend-update-2026-12-17) for two-way chat, profile export, session controls, bookmarks, directory filters, rankings and notifications. Create the new schema indexes before enabling writes in production. The live channel runs on one API instance and uses MongoDB history to recover missed messages.

See [Client integration](CLIENTS.md) for admin, web member, Flutter and WebSocket contracts and the isolated replica-set verification command.

NestJS API scaffold for the Hindu Business Network. Requires Node.js 24.15+ on the 24 line and npm 11. Copy `.env.example` to `.env` for local development; `.env` is ignored by Git.

## Local development
1. Copy the template: `Copy-Item .env.example .env` (PowerShell).
2. Install dependencies with `npm install`.
3. Start the local MongoDB replica set with Docker, or set `MONGODB_URI` to a reachable cloud/local replica set in `.env`.
4. Start the API in watch mode: `npm run start:dev`.

Health/readiness route: `GET /api/v1/health` (pings MongoDB). Swagger docs: `/api/v1/docs` in development only.

## Authentication routes

For browser refresh and logout, include credentials, `X-Client-Type: browser` and the matching `X-CSRF-Token`. Member clients must also send `X-Session-Scope: member` to select the separate member cookies. Admin clients retain their existing cookie names.

- `POST /api/v1/auth/register`, `POST /api/v1/auth/verify-email`, `POST /api/v1/auth/verify-email/resend`
- `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`
- `POST /api/v1/auth/password/forgot`, `POST /api/v1/auth/password/reset`, `POST /api/v1/auth/password/change`
- `POST /api/v1/auth/admin/login`, `GET /api/v1/auth/admin/csrf`, `GET /api/v1/auth/admin/me`
- `GET /api/v1/posts/public`, `GET /api/v1/posts/public/:postId`, `GET /api/v1/posts/public/:postId/comments`
- Member-only `/api/v1/posts/feed`, post CRUD, comments, and like/unlike routes (see the Phase 04 API contract).
- `GET/POST/PATCH /api/v1/members/me/profile`, `GET /api/v1/members/:userId/profile`
- `GET/POST/PATCH /api/v1/members/me/business-profile`, `GET /api/v1/members/:userId/business-profile`

Member signup collects personal details in two steps, requires acceptance of the current terms, and verifies a six-digit email code. Browser verification creates the HttpOnly refresh session and access-token session. Members then submit a business profile with a required PNG/JPEG/WebP logo (max 5 MiB, 25 megapixels) as multipart form data. The backend validates actual image bytes rather than the browser's filename-based MIME label, then stores a resized metadata-free WebP under the ignored `uploads/business-logos/` directory. Logos are never served as static files; the public logo route rechecks listing eligibility.
- `POST /api/v1/connections/requests`, `GET /api/v1/connections/requests`, `GET /api/v1/connections`, and member-scoped accept/reject/withdraw/remove operations.
- `GET /api/v1/membership/plans`, `GET /api/v1/membership/me` (read-only plan/effective-entitlement slice)

Resend delivery requires `RESEND_API_KEY` and a verified `EMAIL_FROM` sender domain. `EMAIL_FROM` accepts either a bare address or a display-name sender such as `Hindu Business Network <noreply@example.com>`. Code messages provide responsive inline-styled HBN-branded HTML and a plain-text fallback. Generate a unique `AUTH_ACCESS_TOKEN_SECRET` of at least 32 characters for each environment. Browser clients send `X-Client-Type: browser`, include credentials, and echo `X-CSRF-Token` for refresh/logout. Mobile clients use the token pair in JSON and store it in OS secure storage. See [authentication design](../plans/backend/AUTHENTICATION.md).

## Structure
- `src/config`: validated runtime configuration.
- `src/common`: cross-cutting HTTP behavior.
- `src/modules/health`: API/database readiness.
- `src/modules/identity`: member accounts, verification codes, login and sessions.
- `src/modules/members`: member/business profiles with owner-derived writes and visibility-filtered reads.
- `src/modules/social`: public/member text feeds, comments, and post likes with owner-derived writes.
- `src/modules/connections`: member connection requests and lifecycle operations; directory/search remains deferred.
- `src/modules/membership`: public configured plan catalog and token-derived effective membership/entitlement reads; purchases are not implemented.
- MongoDB collections and Mongoose schemas are added within their feature modules.
- `test`: auth unit checks and test configuration.

Member email/password authentication, the initial member/business profile API, Phase 04 text-feed backend slice, Phase 05 connection lifecycle API, and Phase 06 read-only membership/entitlement endpoints are implemented. Profile/post media, moderation, directory/search, checkout/subscription changes, chat, and staff administration remain unimplemented. Keep authorization in backend services/guards as feature modules arrive. See `../plans/` for requirements and phase handoff.

List existing `super_admin` accounts with `npm run admin:list`. Create `super_admin` accounts only from a trusted shell by setting `BOOTSTRAP_SUPER_ADMIN_EMAIL` and `BOOTSTRAP_SUPER_ADMIN_PASSWORD` (12–128 characters), then running `npm run admin:bootstrap`. The script refuses to promote or overwrite an existing non-super-admin account and uses the same scrypt password hash format as sign-in. Remove the bootstrap password from the environment immediately afterward.

For local auth UI development only, `npm run member:demo-seed` can create an active member using `DEMO_MEMBER_EMAIL` and `DEMO_MEMBER_PASSWORD`. It requires `ALLOW_DEMO_MEMBER_SEED=true`, rejects production/unknown database names, requires the extra `ALLOW_REMOTE_DEMO_MEMBER_SEED=true` flag for Atlas, and never changes an existing account. Do not use that development seed in production.

The owner-authorized ten-account showcase import is a separate, one-time production operation: `npm run member:seed-live-demos`. It requires `NODE_ENV=production`, `ALLOW_PRODUCTION_DEMO_SEED=HBN_DEMO_10`, and `DEMO_CREDENTIALS_FILE` pointing to a mode-600 text file outside the repository with a `email<TAB>password` header and exactly `hbn-demo-01@example.com` through `hbn-demo-10@example.com`. Run `-- --check` first. The script rejects any existing demo email, creates all accounts and member/business profiles in one MongoDB transaction, and writes clearly marked demo logos to private uploads. These accounts are active Free members with no email verification, actual terms acceptance, paid membership, business review or real-world contact claim. Their synthetic activity appears in internal member counts. Keep the credential file outside Git; do not share it publicly or use these accounts as genuine testimonials or member statistics. Remove the showcase accounts before genuine member reporting if needed.

The owner-requested feed showcase uses `npm run member:seed-demo-posts` with `ALLOW_LIVE_DEMO_POSTS=HBN_DEMO_20` and `DEMO_CREDENTIALS_FILE` set to the private absolute credential-file path. Run `-- --check` to inspect existing marked posts without changing content. The script signs in as the ten fictional members, publishes twenty member-only image posts through the regular API, and adds one clearly labeled demo comment and two demo likes to each post. Images are generated test graphics, then validated and converted to private WebP by the post API. Markers `[HBN DEMO POST 01/20]` through `[HBN DEMO POST 20/20]` make the content identifiable; reruns reuse marked posts and comments, and likes are idempotent. These posts are test fixtures, not real business offers or customer endorsements.

## Admin record management

See the [super-admin endpoint contract](CLIENTS.md#super-admin-record-management) for pending accounts, public content, reviews and private staff drafts. Use a transaction-capable MongoDB replica set. Run npm run test:integration to exercise these operations against an isolated database.
