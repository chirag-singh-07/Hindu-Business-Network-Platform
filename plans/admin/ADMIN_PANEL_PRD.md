# Admin Panel PRD and Permissions
Build in existing `admin-panel/`. Separate authentication, MFA, short sessions and least-privilege roles. Modules: operational metrics (real measured data), verification, member status, reports/moderation, ad review, plans/subscriptions/payment reconciliation, reputation rules/badges, notification templates, audit log, privacy requests. No unrestricted message access; exceptional content review requires authorized case, purpose and audit.

## Initial admin auth slice

The panel uses `POST /api/v1/auth/admin/login` for password validation and `POST /api/v1/auth/admin/verify` for a five-minute, single-use email MFA code. Admin login accepts only active `admin` and `super_admin` roles. Browser refresh credentials are HttpOnly cookies; refresh and logout require the CSRF token. `GET /api/v1/auth/admin/me` is protected by both authentication and an admin-role guard. The panel runs at `http://localhost:3003` in development and uses the shared versioned backend API.

The first super admin is provisioned with the backend's one-time `npm run admin:bootstrap` command. There is no public admin registration or role-promotion route. Staff onboarding, permissions, admin CRUD, audit views, and stronger MFA options are still future work. Live database and Resend delivery are not verified yet.

Roles: owner (configuration/role assignment), support (limited account assistance), verification reviewer, content moderator, ad reviewer, billing operator (financial metadata only), read-only auditor. Separate high-impact permissions and maker-checker for refunds, roles and plan changes. Checklist: [ ] action permission map [ ] MFA/audit [ ] PII masking [ ] approval trails [ ] direct-object authorization checks.
