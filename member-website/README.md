# HBN Member Website

The member-facing web app uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, and shadcn/ui with the `base-nova` style and Base UI primitives.

## Development

```powershell
npm ci
npm run dev
```

The development server uses port `3005`. Public content and auth routes share the responsive HBN navigation and footer; `/member` and its subpages use a focused workspace layout without the marketing navbar/footer. The `/member` feed uses a responsive, Instagram-inspired three-column layout in HBN’s white/orange theme; its left, center, and right columns scroll independently with hidden scrollbars. Other member pages use two columns: navigation and main content. The left-rail “Create a post” action opens `/member/create-post`, where signed-in members can publish text with public or member visibility using the existing backend API. Image selection displays a local preview only and cannot be published until approved upload storage is available. The feed sample is labeled and does not represent live member activity. `/member/profile` remains a profile editor preview, and `/member/followers` shows an empty state until follower data is available. Auth screens call the configured backend: signup and recovery request email codes, verification activates an account, and sign-in uses the secure browser refresh cookie. The member post flow keeps access tokens in memory and refreshes them through the browser cookie/CSRF flow. Profile persistence, member feed reading, follower lists, and media storage/moderation remain pending. Copy `.env.example` to `.env.local` if the API is not at the default URL. Email delivery also requires a verified Resend sender in `backend/.env`. UI tokens and motion styles live in `app/globals.css`, and shadcn components live in `components/ui/`.

The package manifest and lockfile contain the Next.js, React, Tailwind, Base UI and shadcn dependencies. Run `npm ci` for a clean install. In the current checkout, `node_modules` is linked to the existing, version-matched `admin-panel/node_modules` because npm registry access stalled; that local junction is ignored by Git and is not part of the installation instructions.

## Commands

```powershell
npm run typecheck
npm run lint
npm run build
```

See `../plans/checkpoints/PHASE_12_MEMBER_WEBSITE.md` for phase scope and remaining decisions.
