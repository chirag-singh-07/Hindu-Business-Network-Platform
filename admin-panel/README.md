# HBN Admin Panel

The admin authentication and console shell uses the shared NestJS backend API. In development the panel runs at `http://localhost:3003` and the API at `http://localhost:3000`.

## UI & Theme System
- Built with Next.js 16 App Router, Tailwind CSS v4, and **shadcn/ui** (`base-nova` style, `@base-ui/react`, `stone` + `amber` theme preset `bJMTbSeu`, `lucide-react` icons).
- Uses the circular HBN emblem at `public/hbn-logo.jpg` via `BrandMark` and supports Light, Dark, and System themes via `ThemeProvider` and `ModeToggle`.
- The sign-in and password recovery/change screens share a responsive branded auth shell and keep the existing server-side authentication and session protections.
- The desktop auth shell uses the HBN semantic primary color on its left information panel, with theme-aware foreground and supporting surfaces.

## Run locally

1. Configure `backend/.env` with a reachable MongoDB replica set and `AUTH_ACCESS_TOKEN_SECRET` (plus `RESEND_API_KEY` and verified `EMAIL_FROM` for forgot/reset password emails).
2. Provision a super admin if needed using `npm run admin:bootstrap` from `backend/` (or list existing super admins with `npm run admin:list`). Remove `BOOTSTRAP_SUPER_ADMIN_PASSWORD` from the environment afterward.
3. Start the backend with `npm run start:dev` from `backend/`.
4. Copy `.env.example` to `.env.local` if the API is not at the default URL, then run `npm run dev` from this directory.

Admin sign-in requires an active `admin` or `super_admin` account and password (`POST /api/v1/auth/admin/login`). Browser refresh tokens use HttpOnly cookies (`hbn_refresh`) and CSRF protection (`X-CSRF-Token`). There is no public staff registration or role promotion route.

## Routes & Current Scope
- `/` — Restores session cleanly (with abort/timeout guard) and shows the Admin Console when signed in or the Sign-In card when unauthenticated.
- The signed-in overview includes responsive quick navigation, session/account-security controls, live member and business summary cards, a selectable 7/30/90-day signup chart, and a member status diagram. Chart values are loaded from the staff-protected admin API and provide loading/error/empty states.
- The Members view uses the staff-only directory endpoint with bounded search, status filters and cursor pagination. It shows only display name, masked email, account status, join date and business-profile presence. Only super admins see the delete action; the backend revokes sessions and anonymizes/removes related data in a replica-set transaction with a privacy-safe audit entry.
- Verification, content review, businesses management, and activity log navigation entries are still previews; only the business aggregate is currently shown on the dashboard.
- `/login` — Staff email/password sign-in.
- `/forgot-password` — Request a 6-digit password reset code.
- `/reset-password` — Enter reset code (`InputOTP`) and new password.
- `/change-password` — Authenticated password rotation (`POST /api/v1/auth/password/change`).
- `/verify` — Legacy route redirecting cleanly to `/` or `/login`.

Fine-grained staff permissions, audit-log reading, moderation, and verification workflows remain future work. See `../plans/admin/ADMIN_PANEL_PRD.md` and `../plans/checkpoints/PHASE_10_ADMIN_DASHBOARD.md`.
