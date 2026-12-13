# Authentication and Authorization

## Phase 02 implementation

Member authentication is implemented in `backend/src/modules/identity/` as a NestJS module. It currently supports:

- `POST /api/v1/auth/register`, `POST /api/v1/auth/verify-email`, and `POST /api/v1/auth/verify-email/resend` for member-only signup with six-digit email codes.
- `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, and `GET /api/v1/auth/me` for sessions. Member login accepts active member accounts only; staff use the separate `/api/v1/auth/admin/login` endpoint.
- `POST /api/v1/auth/password/forgot`, `/password/reset`, and authenticated `/password/change`.

Passwords use Node's scrypt KDF with a random salt. Access tokens are signed HS256 JWTs with a configurable short lifetime. Refresh credentials are opaque, high-entropy tokens; only their SHA-256 hashes are stored. Rotation revokes the previous session, and reuse of a revoked refresh token revokes the user's remaining sessions. OTP hashes are keyed with the server signing secret, expire after the configured interval, and allow at most five verification attempts per code. Signup never grants a staff role.

Native clients receive access and refresh tokens in JSON and must keep them in OS secure storage. Send `X-Client-Type: browser` from the member website: the API keeps the refresh token in an HttpOnly, SameSite=Lax cookie and returns a readable CSRF cookie plus `X-CSRF-Token` response header. Browser refresh and logout must send that value in the `X-CSRF-Token` request header and include credentials. Access tokens remain short-lived bearer tokens. Production must use HTTPS; cross-site hosting may require an explicit cookie-domain/SameSite decision.

Member registration accepts first/last name, account email, phone, street address and location, a 12–128 character password, and explicit `termsAccepted: true`. The server records the acceptance timestamp and terms version. Email verification creates the first browser session and returns the short-lived access token; the refresh credential remains in the HttpOnly cookie. Signup address/contact data is hidden from account reads and is copied into the owner-only member-profile fields when business onboarding completes.

Email codes use the Resend REST API. Configure `RESEND_API_KEY` and a verified `EMAIL_FROM` value in the ignored `backend/.env`; `EMAIL_FROM` accepts a bare email address or a display-name form such as `Hindu Business Network <noreply@example.com>`. Without both values, email-dependent operations return service unavailable and do not reveal a code. Verification, password reset, and admin-code messages provide responsive inline-styled HTML in HBN orange, cream, and white with a matching plain-text fallback. The code, expiry, and security guidance are present in both formats. A read-only Resend domains check confirmed the configured sender domain as verified on 2026-12-12; live email delivery remains untested.

## Admin authentication slice

Browser refresh and logout use the staff cookie pair by default. Member web requests send `X-Session-Scope: member` with the header value from `hbn_member_csrf` and the HttpOnly `hbn_member_refresh` cookie. Each scope validates its own CSRF pair. The server checks the current account role before rotating a browser session. The scope header only selects cookies and cannot grant a role. Native clients continue to send refresh credentials in the body.

Use `Schema.Types.ObjectId` for session reference decorators and `Types.ObjectId` for document values. The former casts string identifiers from signed access claims when filtering by owner.

The admin panel uses `POST /api/v1/auth/admin/login`, `GET /api/v1/auth/admin/csrf`, `GET /api/v1/auth/admin/me`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, and `/auth/password/*`. Admin login accepts only active `admin`/`super_admin` accounts, verifies the scrypt password hash, and creates a browser session directly (setting the HttpOnly `hbn_refresh` cookie, `hbn_csrf` cookie, and `X-CSRF-Token` response header). The admin route `GET /api/v1/auth/admin/me` combines `AuthGuard` with `AdminRoleGuard`. Refresh and logout require `X-Client-Type: browser` and `X-CSRF-Token`. Super admin accounts are listed via `npm run admin:list` and provisioned via `npm run admin:bootstrap` (supporting multiple `super_admin` accounts; there is no public role promotion endpoint).

Admin provisioning, detailed permission scopes, audit trails, session retention/cleanup, and recovery/incident workflows still require implementation. Email-dependent password reset flows require `RESEND_API_KEY` and `EMAIL_FROM`.

## Remaining authentication work

- Staff role/permission management, account suspension tooling and audit views remain for the admin phase.
- Add session cleanup/retention policy before enabling automatic deletion of expired session records.
- Add real MongoDB integration and end-to-end authorization checks against the configured replica set.
- Confirm browser origin/domain topology and deploy with HTTPS, a strong production signing secret, rate-limit storage shared across instances, and the configured Resend sender.

Social login remains out of scope until account linking and recovery decisions are made.

## Authorization requirements

Authorization is deny-by-default. Staff RBAC and resource policies enforce ownership, account status, relationships, visibility, entitlement, and resource state. Frontend checks are explanatory only. Account lifecycle includes pending verification, active, suspended/locked, deletion requested, and deleted/anonymized states subject to retention rules. Sensitive staff actions must be audited; logs must not contain tokens, OTPs, passwords, or unnecessary personal data.
