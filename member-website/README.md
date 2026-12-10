# HBN Member Website

The member-facing web app uses Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, and shadcn/ui with the `base-nova` style and Base UI primitives.

## Development

```powershell
npm ci
npm run dev
```

The development server uses port `3004`. The current homepage is a static product foundation; login, registration, member routes, and API integration are not implemented yet. UI tokens live in `app/globals.css`, and shadcn components live in `components/ui/`.

## Commands

```powershell
npm run typecheck
npm run lint
npm run build
```

See `../plans/checkpoints/PHASE_12_MEMBER_WEBSITE.md` for phase scope and remaining decisions.
