# HBN Admin Panel

The admin authentication and console shell uses the shared NestJS backend API. In development the panel runs at `http://localhost:3003` and the API at `http://localhost:3000`.

## UI & Theme System
- Built with Next.js 16 App Router, Tailwind CSS v4, and **shadcn/ui** (`base-nova` style, `@base-ui/react`, `stone` + `amber` theme preset `bJMTbSeu`, `lucide-react` icons).
- Uses the circular HBN emblem at `public/hbn-logo.jpg` via `BrandMark` and supports Light, Dark, and System themes via `ThemeProvider` and `ModeToggle`.

## Run locally

1. Configure `backend/.env` with a reachable MongoDB replica set and `AUTH_ACCESS_TOKEN_SECRET` (plus `RESEND_API_KEY` and verified `EMAIL_FROM` for forgot/reset password emails).
2. Provision a super admin if needed using `npm run admin:bootstrap` from `backend/` (or list existing super admins with `npm run admin:list`). Remove `BOOTSTRAP_SUPER_ADMIN_PASSWORD` from the environment afterward.
3. Start the backend with `npm run start:dev` from `backend/`.
4. Copy `.env.example` to `.env.local` if the API is not at the default URL, then run `npm run dev` from this directory.

Admin sign-in requires an active `admin` or `super_admin` account and password (`POST /api/v1/auth/admin/login`). Browser refresh tokens use HttpOnly cookies (`hbn_refresh`) and CSRF protection (`X-CSRF-Token`). There is no public staff registration or role promotion route.

## Routes & Current Scope
- `/` — Restores session cleanly (with abort/timeout guard) and shows the Admin Console when signed in or the Sign-In card when unauthenticated.
- Signed-in pages: `/members` and `/members/:id` (member directory/detail), `/businesses` and `/businesses/:id` (business directory/detail), `/verification`, `/reports`, `/membership`, `/reputation`, `/advertising`, `/admins`, `/activity`, `/privacy-requests`, `/notifications`, and `/settings`.
- The dashboard and each module use the existing HBN logo and shadcn `base-nova` components, with phone-friendly navigation and filters, accessible focus states, session controls, activity-period selection, and module-specific readiness information. Summary cards reflow for narrow screens and footer/header content adapts to small viewports.
- Admin-scoped directory, moderation, verification, billing, audit, privacy, and team APIs are not implemented. Pages show clear unavailable states and do not fabricate member records, metrics, reports, or staff accounts. Search/filter and period controls work as UI controls, but have no records to filter until an authorized API is connected.
- `/login` — Staff email/password sign-in.
- `/forgot-password` — Request a 6-digit password reset code.
- `/reset-password` — Enter reset code (`InputOTP`) and new password.
- `/change-password` — Authenticated password rotation (`POST /api/v1/auth/password/change`).
- `/verify` — Legacy route redirecting cleanly to `/` or `/login`.

These pages provide an authenticated UI foundation only; they do not grant access or apply platform changes. Admin CRUD, detailed permissions, audit, moderation, and live operational data will be added in later slices. See `../plans/admin/ADMIN_PANEL_PRD.md` and `../plans/checkpoints/PHASE_10_ADMIN_DASHBOARD.md`.
