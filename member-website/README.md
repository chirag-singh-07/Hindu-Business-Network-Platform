# HBN Member Website

The member-facing web app uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, and shadcn/ui with the `base-nova` style and Base UI primitives.

## Development

```powershell
npm ci
npm run dev
```

The development server uses port `3005`. All routes share the responsive HBN navigation and footer. The UI includes the home, about, how-it-works, membership, legal-centre and policy pages, plus sign-in, registration, email verification, and password recovery screens. The homepage and public pages use a white-and-orange design, community photography, expanded content, and reduced-motion-aware interactions. Auth screens call the configured backend: signup and recovery request email codes, verification activates an account, and sign-in uses the secure browser refresh cookie. Copy `.env.example` to `.env.local` if the API is not at the default URL. Email delivery also requires a verified Resend sender in `backend/.env`. UI tokens and motion styles live in `app/globals.css`, and shadcn components live in `components/ui/`.

The package manifest and lockfile contain the Next.js, React, Tailwind, Base UI and shadcn dependencies. Run `npm ci` for a clean install. In the current checkout, `node_modules` is linked to the existing, version-matched `admin-panel/node_modules` because npm registry access stalled; that local junction is ignored by Git and is not part of the installation instructions.

## Commands

```powershell
npm run typecheck
npm run lint
npm run build
```

See `../plans/checkpoints/PHASE_12_MEMBER_WEBSITE.md` for phase scope and remaining decisions.
