# HBN Admin Panel

The initial admin auth experience uses the shared backend API. In development the panel runs at `http://localhost:3003` and the API at `http://localhost:3000`.

## Run locally

1. Configure `backend/.env` with a reachable MongoDB replica set, `AUTH_ACCESS_TOKEN_SECRET`, `RESEND_API_KEY`, and a verified `EMAIL_FROM` sender.
2. If the database has no super admin, set `BOOTSTRAP_SUPER_ADMIN_EMAIL` and `BOOTSTRAP_SUPER_ADMIN_PASSWORD` in the backend environment and run `npm run admin:bootstrap` from `backend/`. Remove the bootstrap password from the environment afterward.
3. Start the backend with `npm run start:dev` from `backend/`.
4. Copy `.env.example` to `.env.local` if the API is not at the default URL, then run `npm run dev` from this directory.

Admin sign-in requires an active `admin` or `super_admin` account, its password, and a one-time code sent through Resend. Browser refresh tokens use HttpOnly cookies and CSRF protection. There is no public staff registration or role promotion route.

## Current scope

The panel currently provides sign-in, email MFA, password recovery, and session restoration/sign-out. Admin CRUD, detailed permissions, audit, moderation, and dashboard data will be added in later slices. See `../plans/admin/ADMIN_PANEL_PRD.md` and the Phase 10 checkpoint.
