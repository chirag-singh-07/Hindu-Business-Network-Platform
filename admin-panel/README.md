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
- The signed-in overview shows the registration timeline, member status distribution and business counts. The top bar links to Members.
- `/login` — Staff email/password sign-in.
- `/forgot-password` — Request a 6-digit password reset code.
- `/reset-password` — Enter reset code (`InputOTP`) and new password.
- `/change-password` — Authenticated password rotation (`POST /api/v1/auth/password/change`).
- `/verify` — Legacy route redirecting cleanly to `/` or `/login`.

The Members page includes filtered search, pagination, session recovery and confirmed super-admin deletion. The backend supports case review and audit APIs. Those two admin screens and business verification remain previews. See [client integration](../backend/CLIENTS.md).
