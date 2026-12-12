# Phase 12 — MEMBER WEBSITE
**Status:** UI foundation in progress. **Depends on:** prior phases and relevant product/legal decisions.

## Objective
Deliver the approved scope for MEMBER WEBSITE. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Confirm initial app foundation requirements and dependencies from `plans/website/WEBSITE_PRD.md` and the adopted Next.js web stack.
- [x] Establish a separate `member-website/` Next.js App Router app, shadcn/ui `base-nova` Base UI components, and white/orange semantic theme tokens.
- [x] Add responsive home/about/how-it-works/membership pages, sign-in/registration/email-verification/password-recovery UI, and the legal centre plus five policy draft pages.
- [x] Extend the home page with an announcement strip, orange community ticker, locally generated community image, values, a getting-started path, membership overview and FAQs; add responsive motion and hover feedback with reduced-motion support.
- [ ] Connect auth screens to the member backend API and verify browser cookie/CSRF/session behavior.
- [ ] Implement only approved backend, data/API, client and admin scope for this phase.
- [ ] Update affected product/technical documentation and API/schema contracts.

## Files/modules
- `member-website/`: app routes, Tailwind v4/shadcn config, reusable auth/legal components, page content, UI components, theme tokens, logo, and README.
- Auth forms are presentation only; they do not call backend endpoints. No member profile, private route, or business workflow is implemented.

## Data and API changes
Document migrations, backfill/retention implications and endpoint/event changes here before implementation.

## Verification and completion criteria
- [ ] Unit/integration/authorization checks for changed behavior.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
- Repository workflow note (2026-12-12): all AI coding assistants now work directly on `main`, commit completed changes there, and push to `origin/main` after checks and handoff updates. See `AGENTS.md` and the assistant-specific instruction pointers; never force-push or bypass branch protection.
- 2026-12-12 responsive refinement: adjusted mobile header, hero sizing/actions, and member-space card spacing. `npx tsc --noEmit --incremental false` and `npm run lint` passed from the attached task worktree; `npm run build` passed from a temporary writable source copy using the installed compatible dependency tree. The built page was visually inspected at desktop size. Exact phone/tablet viewport testing could not be captured because the available in-app browser did not expose a working viewport override; complete that check when responsive emulation is available.
- Initial shadcn CLI initialization and `npm ci` stalled because npm registry access did not return. The member app currently uses an ignored local junction to the admin app's installed package tree for checks and local preview; the committed package manifest/lockfile remain independently installable once registry access is available. Port 3004 was already occupied during local preview, so member website scripts now use port 3005.
- For the 2026-12-12 home page update, `npm run typecheck`, `npm run lint`, and `npm run build` pass. The local browser showed the updated sections and image at `http://localhost:3005`; refreshing after the final tablet navigation breakpoint adjustment timed out, so the responsive visual review remains incomplete. The shell HTTP request to port 3005 also timed out. An existing dev process on port 3004 was left untouched.
- No API/authenticated member flows are implemented in this UI slice.

## Next phase dependency
Next: complete scoped lint/build and responsive visual review; then connect sign-in/registration/recovery UI to the backend auth API and verify secure browser session transport before adding protected profile/member routes. This phase remains incomplete until all applicable criteria are evidenced.
