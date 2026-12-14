[VPS installation, updates and rollback](../VPS-DEPLOYMENT.txt)

# HBN Member Website

The member-facing web app uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, and shadcn/ui with the `base-nova` style and Base UI primitives.

## Development

Browser sessions use `hbn_member_refresh` and `hbn_member_csrf` independently of the admin panel. Use the matching backend version and sign in again once when upgrading from the shared cookies.

```powershell
npm ci
npm run dev
```

The member app runs at http://localhost:3005 and uses NEXT_PUBLIC_API_BASE_URL (default http://localhost:3000/api/v1). Set it before building, allow the exact site origin in backend CORS_ORIGINS and keep both services on the same site. Sign in at /login. Signup, verification, recovery and business setup use the API. Email requires a verified Resend sender. Access tokens stay in memory. Member browser sessions rotate through member-scoped CSRF and refresh cookies.

## Signed-in workspace

| Path | Available actions |
| --- | --- |
| /member and /member/create-post | Scroll through automatic ten-post batches. Select the like count to see visible profiles or the comment count to open a discussion. Publish text, like, comment, edit or delete your content, or report content. Attach one JPEG, PNG or WebP up to 5 MiB and 25 megapixels. |
| /member/profile | Save personal and business profiles, change visibility and password, or unblock accounts. New businesses use /member/business-setup. |
| /member/explore and /member/followers | Search visible profiles, inspect shared business information, follow, unfollow, connect or block. Following is separate from connections. |
| /member/connections | View accepted connections, manage received and sent requests, and open reviews or messaging. |
| /member/messages and /member/notifications | Check requests, received reviews and unread conversations. Direct messages require chat access and a current connection. Use Mark as read to send a receipt. Foreground inbox, newest thread and activity counts refresh periodically. |
| /member/reviews | View received reviews and report them. Write or withdraw reviews from a connection's details. |
| /member/membership | Inspect effective features and the published plan catalog. Billing is outside this release. |
| /member/ad-drafts | Create, edit and delete private drafts. No ad delivery. |

See [backend client contracts](../backend/CLIENTS.md) for permission and pagination rules.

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
