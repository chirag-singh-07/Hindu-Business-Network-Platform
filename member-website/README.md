# HBN Member Website

The member-facing web app uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, and shadcn/ui with the `base-nova` style and Base UI primitives.

## Development

Browser sessions use `hbn_member_refresh` and `hbn_member_csrf` independently of the admin panel. Use the matching backend version and sign in again once when upgrading from the shared cookies.

```powershell
npm ci
npm run dev
```

The development server uses port `3005`. Public content and legal routes share the responsive HBN navigation and footer. Auth routes (`/login`, `/register`, `/verify-email`, `/forgot-password`, and `/reset-password`) use a focused layout without the public navbar/footer; `/member` and its subpages also hide the public chrome. The `/member` feed uses a responsive, Instagram-inspired three-column layout in HBN’s white/orange theme; its columns scroll independently with hidden scrollbars. Other member pages use two columns: navigation and main content. The sidebar links to `/member/profile`, `/member/followers`, `/member/connections`, `/member/explore`, `/member/notifications`, and `/member/messages`; create-post opens `/member/create-post`. Connections load accepted and pending relationships from the API, show privacy-filtered profile names/headlines, and support existing connection actions. Explore, notifications, and messages explain that their backend capabilities are not available yet; follower data also remains unavailable. Text posts publish through the member API, while image selection is a local preview until approved upload storage is available. The feed sample is labeled and does not represent live activity. Auth screens call the configured backend and member API access tokens stay in memory with refresh through the browser cookie/CSRF flow. Profile persistence, live feed reading, member discovery, followers, notifications, messages, and media storage/moderation remain pending. Copy `.env.example` to `.env.local` if the API is not at the default URL. Email delivery also requires a verified Resend sender in `backend/.env`. UI tokens and motion styles live in `app/globals.css`, and shadcn components live in `components/ui/`.

The package manifest and lockfile contain the Next.js, React, Tailwind, Base UI and shadcn dependencies. Run `npm ci` for a clean install. In the current checkout, `node_modules` is linked to the existing, version-matched `admin-panel/node_modules` because npm registry access stalled; that local junction is ignored by Git and is not part of the installation instructions.

## Commands

```powershell
npm run typecheck
npm run lint
npm run build
```

See `../plans/checkpoints/PHASE_12_MEMBER_WEBSITE.md` for phase scope and remaining decisions.
