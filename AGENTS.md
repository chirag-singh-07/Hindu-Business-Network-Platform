# Hindu Business Network Platform — AI Developer Instructions

Read these files before making any code or architecture changes:
1. `plans/CURRENT_STATUS.md` — current implementation state, verified checks, known issues, and exact next task.
2. `plans/CHANGELOG.md` — recent changes across sessions.
3. `plans/ROADMAP.md` and `plans/RISKS_AND_DECISIONS.md` — active stack decisions and open risks.
4. `plans/architecture/ADR-001-BACKEND-STACK.md` and `plans/architecture/API_DOCUMENTATION.md`.
5. The relevant phase checklist in `plans/checkpoints/`.

## Locked Stack & Conventions
- **Backend (`backend/`)**: NestJS 11, TypeScript (strict), MongoDB + Mongoose 9, Zod environment validation, Swagger/OpenAPI (`/api/v1/docs` in non-production). Enforce authentication, RBAC, ownership, and field projections server-side with explicit DTOs.
- **Admin Panel (`admin-panel/`)**: Next.js 16 App Router (`--port 3003`), React 19, Tailwind CSS v4, **shadcn/ui (`base-nova` style, `@base-ui/react`, `stone` + `amber` theme preset `bJMTbSeu`, `lucide-react` icons)**. Follow `.agents/skills/shadcn/SKILL.md` rules: use semantic tokens (`bg-background`, `bg-card`, `bg-primary`, `bg-sidebar`, `text-muted-foreground`), `FieldGroup` + `Field`, `InputGroup`, `Card`, `Alert`, `Badge`, `Avatar`, `Spinner`, and Base UI `render` props (not `asChild`).
- **Public Website (`website/`)**: Next.js marketing and legal draft routes.
- **Member Website (`member-website/`) & Mobile App (`mobile-app/`)**: Planned Next.js member web app and Flutter/Dart mobile app (not yet implemented).

## Environment & Security Rules
- Never commit `.env` files, API keys, database passwords, tokens, or PII. Only update `.env.example` with safe placeholders.
- Keep `backend/src/config/environment.ts` synchronized with `backend/.env.example`.
- All admin routes require browser headers (`X-Client-Type: browser`), HttpOnly `hbn_refresh` cookie, `X-CSRF-Token` validation on refresh/logout, and `AuthGuard` + `AdminRoleGuard`.

## Verification Commands
- **Backend (`backend/`)**: `npm run typecheck`, `npm run lint`, `npm run build`, `npm test`, `npm run admin:list`, `npm run admin:bootstrap`.
- **Admin Panel (`admin-panel/`)**: `npm run typecheck`, `npm run lint`, `npm run build`.

## End-of-Session Handoff Rule
Before finishing any meaningful feature or fix, update:
- `plans/CURRENT_STATUS.md`
- `plans/CHANGELOG.md`
- The active phase checkpoint in `plans/checkpoints/`
- Any affected API, schema, or README docs.
