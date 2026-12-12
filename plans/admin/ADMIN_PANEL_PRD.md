# Admin Panel PRD and Permissions
Build in existing `admin-panel/`. Separate authentication, MFA, short sessions and least-privilege roles. Modules: operational metrics (real measured data), verification, member status, reports/moderation, ad review, plans/subscriptions/payment reconciliation, reputation rules/badges, notification templates, audit log, privacy requests. No unrestricted message access; exceptional content review requires authorized case, purpose and audit.

## Initial admin auth slice

The panel uses `POST /api/v1/auth/admin/login` for active `admin` and `super_admin` password authentication and session creation (email MFA OTP was removed from admin login per owner decision). Browser refresh credentials use HttpOnly cookies (`hbn_refresh`); refresh and logout require `X-CSRF-Token`. `GET /api/v1/auth/admin/me` is protected by `AuthGuard` and `AdminRoleGuard`. The panel runs at `http://localhost:3003` in development using shadcn/ui (`base-nova`, `stone`/`amber` theme preset `bJMTbSeu`) with dedicated routes `/`, `/login`, `/forgot-password`, `/reset-password`, `/change-password`, and `/verify` (redirects to `/` or `/login`).

## Dashboard UI foundation

The signed-in panel now includes responsive UI routes for `/members`, `/businesses`, `/verification`, `/reports`, `/membership`, `/reputation`, `/advertising`, `/admins`, `/activity`, `/privacy-requests`, `/notifications`, and `/settings`, plus member/business record-detail route layouts. Navigation, search/status filters, and the overview period selector are interactive. These screens are UI previews: member/business/admin/audit/moderation/verification data and write endpoints are not connected. They do not expose member contact details or private message content and do not perform account, review, billing, or privacy actions.

Super admin accounts are listed with `npm run admin:list` and created with `npm run admin:bootstrap` inside `backend/` (multiple `super_admin` accounts are supported for client and developer access). There is no public admin registration or role-promotion route. Staff onboarding, permissions, admin CRUD, audit views, and optional stronger MFA remain future work. Resend delivery (`RESEND_API_KEY` and `EMAIL_FROM`) is still required for password recovery emails.

Roles: owner (configuration/role assignment), support (limited account assistance), verification reviewer, content moderator, ad reviewer, billing operator (financial metadata only), read-only auditor. Separate high-impact permissions and maker-checker for refunds, roles and plan changes. Checklist: [ ] action permission map [ ] MFA/audit [ ] PII masking [ ] approval trails [ ] direct-object authorization checks.
