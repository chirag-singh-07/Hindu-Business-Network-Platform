[VPS installation, updates and rollback](../VPS-DEPLOYMENT.txt)

# HBN Admin Panel

City groups & events includes a live group activity report with joined,
event, RSVP and check-in counts. Staff can send one in-app reminder to each
current registrant 1–48 hours before a published event. Repeating the action
does not create duplicate notices. This does not send email or phone push.

Learning credits in Services lets staff review member course attendance,
approve one internal credit per completed hour (maximum ten per course), or
reverse an approved award with a reason. Proof links are staff-only.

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

## Navigation

The sticky header displays the current section. Use Find a page or Ctrl+K (Command+K on Mac) and press Enter to open the first match. Desktop users can collapse the sidebar. Phones use a navigation drawer. The account menu includes Check session, Change password and Sign out. System pages require a super-admin account.

## Routes & Current Scope
- `/` — Restores session cleanly (with abort/timeout guard) and shows the Admin Console when signed in or the Sign-In card when unauthenticated.
- Signed-in pages can be bookmarked with /#overview, /#members, /#businesses, /#verification, /#content-review and /#activity-log. The last two require a super admin. The overview shows daily registrations for 7, 30 or 90 days, account status and business totals.
- `/login` — Staff email/password sign-in.
- `/forgot-password` — Request a 6-digit password reset code.
- `/reset-password` — Enter reset code (`InputOTP`) and new password.
- `/change-password` — Authenticated password rotation (`POST /api/v1/auth/password/change`).
- `/verify` — Legacy route redirecting cleanly to `/` or `/login`.

The Members page includes filtered search, pagination, session recovery and confirmed super-admin deletion. Businesses and Verification share searchable, paginated profiles and status totals. Verification is read-only. Super admins can explicitly open reported content, dismiss a report or remove content with a reason and confirmation, and inspect audit events. Opening evidence creates an audit record. See [client integration](../backend/CLIENTS.md).

## Network overview

Open /#overview. Choose 7, 30 or 90 days for registrations and community activity. Tap or drag across a trend chart to inspect a day, or use the arrow keys while focused. Select a card heading to open its report. Member status, business verification, premium membership and entitlements reflect current records. Refresh reloads the complete dashboard from the shared staff endpoint.

## Community and services

Sign in as staff at http://localhost:3003 and use the sidebar or bookmark /#messaging, /#posts, /#reviews, /#memberships or /#ad-drafts. Messaging, Reviews and Ad drafts have 7/30/90-day summaries with selectable daily bars. Posts has text search, comment threads and like counts for public posts. Memberships searches the directory and loads a member's current plan and entitlement keys on selection. Both staff roles can read these reports. Super admins have the management actions below. Private evidence stays behind audited super-admin report review. Payments, entitlement grants and ad delivery remain outside these pages.

## Managing records

On Members, select View member to see the ID and entitlements. Super admins can create a pending member, delete an account or add a staff review for an active member. Ask the new member to register with the same address. No invite is sent. On Posts, publish or delete public posts and expand a thread to manage comments. Reviews lists records below the peer rating charts. Opening text is logged and reveals the delete action. Ad drafts includes a private list and creation form below the network summary. All deletes require confirmation.

The branded session screen covers initial checks on /, /login, /verify and /change-password. The manual Check session action keeps the page mounted beneath the screen. The logo ring respects reduced motion.
