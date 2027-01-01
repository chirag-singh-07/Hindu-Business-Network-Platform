[VPS installation, updates and rollback](../VPS-DEPLOYMENT.txt)

# HBN Member Website

When paid checkout is available, a signed-in Free member may see a Premium plans prompt after one minute. It appears once per tab session; “Don’t show again today” is saved for that account on this browser through the local calendar day. The prompt opens `/member/membership` and never starts a payment itself.


The member website shares the mobile app's blue/navy visual direction. Light and
dark themes follow the device by default and can be changed from the public,
auth and member headers. The member shell, activity inbox and session loading
screen retain the existing API and authentication behavior.

The member inbox now shows event reminders, event cancellation and learning review notices.
City event cards can share their public registration links on WhatsApp.

Learning & credits lets members submit a recent completed course with 1–10
hours and an optional HTTPS proof link. Submissions stay pending until staff
review; only approved hours count as internal HBN credits.

The member workspace includes City groups & events. An event link from the
landing site opens the matching event for a signed-in member to RSVP. A visitor
can create a free verified account first; no guest contact form is stored.

The member-facing web app uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, and shadcn/ui with the `base-nova` style and Base UI primitives.

## Development

Browser sessions use `hbn_member_refresh` and `hbn_member_csrf` independently of the admin panel. Use the matching backend version and sign in again once when upgrading from the shared cookies.

```powershell
npm ci
npm run dev
```

The member app runs at http://localhost:3005 and uses NEXT_PUBLIC_API_BASE_URL (default http://localhost:3000/api/v1). Set it before building, allow the exact site origin in backend CORS_ORIGINS and keep both services on the same site. Sign in at /login. Signup, verification, recovery and business setup use the API. Email requires a verified Resend sender. Access tokens stay in memory. Member browser sessions rotate through member-scoped CSRF and refresh cookies.

## Signed-in workspace

`/member/requirements` lets a member submit a text-only buy, sell or supplier requirement for staff review, browse approved public listings, send one private response to another member, inspect replies to their own listings and close a listing. `/member/membership` shows the live commerce catalog and opens Razorpay only when the backend enables checkout; the signed result is sent to the backend for captured-payment verification. `/member/referrals` shows direct ₹100 renewal credits after referred payments pass the original refund window. These payment actions still require merchant test and live acceptance before production checkout is enabled.

| Path | Available actions |
| --- | --- |
| /member, /member/create-post, /member/posts, /member/posts/[id] | Scroll the live cursor-paginated feed, publish and manage posts with optional images, comment, react, save, report, and open a member's published posts. Feed placements request approved pilot ads and report an impression only when at least half is visible. |
| /member/saved | Browse and remove private saved posts. |
| /member/profile | View your business picture, live counts, posts and business details; use Edit to save personal and business profiles, change visibility and password, or unblock accounts. New businesses use /member/business-setup. |
| /member/explore and /member/followers | Search visible profiles, open a full peer profile with visible business picture, counts, posts and reviews, follow, unfollow, connect or block. Following is separate from connections. |
| /member/connections | View accepted connections, manage received and sent requests, and open reviews or messaging. |
| /member/messages and /member/notifications | Read activity inbox alerts, mark them seen, manage message/connection/review preferences, and remove registered devices. Messages use REST history/receipts plus the authenticated live WebSocket for new-message hints, presence and opt-in typing. Direct messages require chat access and an accepted connection. External push delivery is not configured. |
| /member/reviews | View received reviews and report them. Write or withdraw reviews from a connection's details. |
| /member/membership | Inspect effective entitlements and the published plan catalog. Purchasing is intentionally deferred. |
| /member/ad-drafts and /member/ad-campaigns | Create private drafts, submit one draft to the free sponsored pilot, review its status and aggregate delivery counts, or cancel an open campaign. Staff approval is required. |
| /member/impact and /member/rankings | View private points history, badges, own activity counts, and the monthly or all-time peer rating leaderboard. |
| /member/referrals | Copy or WhatsApp-share a direct signup link, view verified direct registrations, and see that rewards are unavailable until paid membership/payment verification and terms are ready. |
| /member/settings | Review sessions, end other sessions, download the private account export, and submit or cancel an account deletion request. |

Profile business settings include private verification status, staff feedback and profile-only resubmission. Explore includes suggestions and exact city/state filters only when the API reports the required entitlement.

See [backend client contracts](../backend/CLIENTS.md) for permission and pagination rules.

Signup links may include `?ref=<member-code>`. Registration carries the code to the backend for direct attribution; invalid or inactive codes are rejected. Referral details and counts are available only to the signed-in member who owns the code. Rewards and multi-level commissions are not active.

The package manifest and lockfile contain the Next.js, React, Tailwind, Base UI and shadcn dependencies. Run `npm ci` for a clean install. In the current checkout, `node_modules` is linked to the existing, version-matched `admin-panel/node_modules` because npm registry access stalled; that local junction is ignored by Git and is not part of the installation instructions.

## Feed sharing and updates

Share opens Copy link and the native share option on supported devices. Public links at /posts/:id show public content, totals and comments. Members-only links at /member/posts/:id require sign-in and return to that post after login. The newest feed page is checked every 30 minutes while visible. Use Refresh to check immediately. Show latest posts refreshes from the top. An interrupted next batch can be retried without clearing earlier posts.

## Commands

```powershell
npm run typecheck
npm run lint
npm run build
```

See `../plans/checkpoints/PHASE_12_MEMBER_WEBSITE.md` for phase scope and remaining decisions.

## Member form validation

Use the examples and checks in lib/field-rules.ts alongside components/checked-form.tsx for member forms. Keep visible labels and supply a prompt for selects or instructions for file fields. The form reports invalid fields on blur and submission and focuses the first error on submit. Form values are trimmed, country codes uppercased and phone separators removed. Passwords retain their original spacing. Server validation still applies.

Run `node --test tests/field-rules.test.mjs` from this directory to check the rules.
