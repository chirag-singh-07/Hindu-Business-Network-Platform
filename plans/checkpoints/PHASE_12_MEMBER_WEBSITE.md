# Phase 12 — MEMBER WEBSITE
**Status:** Foundation in progress. **Depends on:** prior phases and relevant product/legal decisions.

## Objective
Deliver the approved scope for MEMBER WEBSITE. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Confirm initial app foundation requirements and dependencies from `plans/website/WEBSITE_PRD.md` and the adopted Next.js web stack.
- [x] Establish a separate `member-website/` Next.js App Router app, shadcn/ui `base-nova` Base UI components, and white/orange semantic theme tokens. Keep this first slice static; authentication and API integration are future work.
- [ ] Implement only approved backend, data/API, client and admin scope for this phase.
- [ ] Update affected product/technical documentation and API/schema contracts.

## Files/modules
- `member-website/`: initial Next.js app, Tailwind v4/shadcn config, UI components, homepage, and README.
- This initial visual foundation does not implement member auth, profile fetches, private route protection, or business workflows.

## Data and API changes
Document migrations, backfill/retention implications and endpoint/event changes here before implementation.

## Verification and completion criteria
- [ ] Unit/integration/authorization checks for changed behavior.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
- Initial shadcn CLI initialization and `npm ci` could not complete because npm registry access stalled. Typecheck was attempted and failed because the interrupted install left implicit type definitions missing; lint and build were not run because dependencies are incomplete. The scaffold was based on the existing admin app's pinned compatible Next/shadcn/Tailwind stack and components. Verify clean install and all checks when registry access is available.
- No API/authenticated member flows or runtime visual review are included in this foundation slice.

## Next phase dependency
Next: verify a clean member-website dependency install/build, then plan sign-in/onboarding and session transport against the backend auth contract before implementing protected profile/member routes. This phase remains incomplete until all applicable criteria are evidenced.
