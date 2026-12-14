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
- **Member Website (`member-website/`)**: Next.js member web app with the white/orange UI foundation and auth/legal previews; auth forms are not yet connected to the backend.
- **Mobile App (`mobile-app/`)** uses Flutter/Dart for Android and iOS.

## Required skills for mobile work

Every AI coder working on `mobile-app/` must read and use `ui-ux-pro-max` with its Flutter guidance and the applicable skills from `dart-flutter@dart-flutter` before editing. For layout work use `flutter-build-responsive-layout` or `flutter-fix-layout-issues`. For verification use `flutter-add-widget-test` where applicable and `dart-run-static-analysis`. Other AI clients must read the equivalent installed skill files. If a required skill is unavailable, report it and set it up before editing. See `mobile-app/README.md` for installation.

For UI redesigns, audit first without edits and obtain approval for the audit recommendations and then the design system. Change one approved screen at a time. Preserve business logic, API contracts and data models unless explicitly approved. Run Flutter analysis, tests and a target build after each screen, report the result and wait for approval before continuing.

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

## Required AI-Coder Delivery Workflow
These instructions apply to every AI coding assistant working in this repository. Complete this workflow after each requested code change unless the user explicitly asks to skip or defer a step:
1. Read the current status, changelog, roadmap, and relevant checkpoint before editing.
2. Review the final diff for correctness, scope, generated files, credentials, `.env` files, and personal or production data. Never commit secrets or local environment files.
3. Run the relevant typecheck, lint, build, and requested tests. Do not claim checks passed unless they were run successfully; record skipped checks and the reason.
4. Update `plans/CURRENT_STATUS.md`, `plans/CHANGELOG.md`, the active `plans/checkpoints/` file, and affected API/schema/README documentation. Keep these files accurate so the next AI coder can continue without asking for project status.
5. Work directly on the `main` branch. Before editing, confirm `git branch --show-current` returns `main`; do not create or switch to task branches. If another checkout has unrelated uncommitted changes, use a separate worktree that is also checked out on `main`. Preserve unrelated user changes.
6. Commit completed changes on `main` and push them directly to `origin/main` after checks. Never force-push. Do not create a pull request for routine changes.

If credentials, network access, branch protection, or repository permissions prevent a push to `main`, finish all local work, explain the exact blocker, and leave a clean handoff. Never bypass branch protection or force-push. Respect a user instruction to keep changes local or defer a push. Do not ask for routine push permission again; the repository owner has authorized this workflow.

## Repository Instruction Files
- `AGENTS.md` is the canonical source for project-wide AI-coder rules.
- `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/rules/project-handoff.mdc`, and `.windsurf/rules/project-handoff.md` must point assistants back to this file and preserve its delivery workflow.

## Active Phase Handoff (2026-12-10)
- Phase 03 member/business profiles, Phase 04 social feed, Phase 05 connections, and Phase 06 membership read-model backend slices are in progress. Read `plans/CURRENT_STATUS.md` and the relevant phase checkpoint before changing these domains.
- Profile routes live under `/api/v1/members`; every route requires a member access token. Derive owner identity from the token, never accept a user ID for self-service writes, and preserve response projections/visibility rules in `plans/features/MEMBER_PROFILES.md`.
- Social routes live under `/api/v1/posts`. Anonymous reads are restricted to public published posts/comments; member routes require a member-role bearer token. Derive post/comment/reaction ownership from the token, use cursor pagination, and keep posts/comments separate from unbounded reactions. Preserve the route and privacy contract in `plans/features/SOCIAL_FEED.md`.
- Connection routes live under `/api/v1/connections`; require a member bearer token, derive participant identity from the token, enforce recipient/requester state transitions, and return no profile/contact fields. Preserve the lifecycle contract in `plans/features/CONNECTIONS.md`.
- Membership routes live under `/api/v1/membership`. `/me` requires a member bearer token, and premium entitlements must be decided server-side from an active in-period subscription snapshot. Never grant access from client state; see `plans/features/MEMBERSHIP.md`.
- `verificationStatus` is staff-controlled; GSTIN and account email must not appear in peer profile responses. Do not implement uploads or verification review without an approved storage and review policy.
- Backend `npm run typecheck`, `npm run lint`, and `npm run build` pass for the current Phase 03/04/05/06 slices. `start:dev` and `start:debug` use `backend/scripts/dev-watch.cjs` to avoid taskkill on an already-exited PID. MongoDB ping returned `ECONNREFUSED`; runtime readiness remains unverified. Billing provider/commercial/grant-audit decisions remain open; do not implement payment flows or manual grants until approved. Next: review profile/feed/connection authorization, media/moderation scope, directory policy, and membership entitlement edge cases. Resend credentials are deferred and not a blocker.
