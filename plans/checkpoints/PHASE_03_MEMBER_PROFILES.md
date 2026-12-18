# Phase 03 — MEMBER PROFILES

## 2026-12-17 - Member policies

Profile-only review uses the submitted business fields, per-submission ID, private reason and audited decision. Material edits invalidate pending or approved submissions. No new uploads. See [policy contracts](../../backend/CLIENTS.md#member-policies-and-apis).

## 2026-12-19 - Business listing privacy controls

Added owner-controlled business listing audience (`private`, `members`, `public`) and independent contact audience with the same values. The member website business profile editor explains that public directory listing and public contact exposure require separate choices. Existing records are unchanged; the public directory endpoint is still pending. Backend and member website typecheck, lint and production builds pass. No tests or live API writes were run.

## 2026-12-17 - Shared API

Added private registration and profile export, own stats and a cancellable account deletion request. The export excludes credentials and message history. See [client contracts](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-17 - Mobile profiles and account settings

Mobile displays peer projections from protected profile routes and hides owner controls. Only the owner sees follower and following counts. Posts are filtered from the member feed. Each batch reads up to three pages of 50 per collection and marks partial counts with +. No server schema changes. A synced avatar needs approved private storage, and efficient author totals will require dedicated server reads.

## 2026-12-17 - Mobile messaging and navigation

Signed-in GET checks on a Vivo returned empty personal and business profiles. Both setup forms opened. Blank submission showed the full name and business logo validation messages. No test records were created. Existing-record editing and saving were tested against mock HTTP. Live verification of POST and PATCH requires approved profile data and a real business logo.

## 2026-12-17 - Flutter profiles and email verification

The Flutter client reads, creates and updates the signed-in member via /members/me/profile and /members/me/business-profile. Business creation sends multipart data with a logo and may also create the personal profile from registration data. Changes use JSON PATCH with a client allowlist. Verification stays staff-controlled. Location and contact sharing default to private. No server or schema changes.

## 2026-12-14 backend progress
Optional country codes may be empty. Blocked peers cannot read each other’s profile or business data. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress (backend profile slice implemented; verification pending). **Depends on:** Phase 02 member auth.

## Objective
Deliver the approved scope for MEMBER PROFILES. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Confirm the Phase 03 backend slice and ownership/privacy boundaries.
- [x] Add member and business profile schemas, DTO validation, authenticated routes, and owner-derived CRUD.
- [x] Add safe member/business reads with visibility filtering; hide account full name, GSTIN, and private contact/location fields from peer reads. Require member-role tokens on the module routes.
- [x] Update API, data-model, feature, backend README, and AI handoff documentation.
- [x] Backend `npm run typecheck` passes.
- [x] Backend `npm run lint` passes.
- [x] Backend `npm run build` passes.
- [x] Import `IdentityModule` into `MembersModule` so the shared `AuthGuard` can resolve `AuthService` during Nest startup.
- [x] Require peer profile owners to remain active member accounts; inactive, missing, or role-changed accounts are hidden with not-found responses.
- [x] Add focused service tests for inactive-owner hiding and peer response projection.
- [x] Run Phase 03 focused service tests, backend typecheck, lint, and production build.
- [x] Implement restricted business-logo upload for signup onboarding (PNG/JPEG/WebP signature validation, 5 MiB cap, UUID filenames, private ignored local folder, no static exposure).
- [x] Add separate business and contact visibility values for member-controlled public directory opt-in; keep member profile visibility unchanged.

## Files/modules
`backend/src/modules/members/` (module, controller, service, schemas, DTOs); `backend/src/app.module.ts`; `backend/src/modules/README.md`; `backend/README.md`; `plans/features/MEMBER_PROFILES.md`; `plans/architecture/API_DOCUMENTATION.md`; `plans/architecture/DATABASE_DOCUMENTATION.md`; root README, AGENTS, status, roadmap, changelog, and this checkpoint.

## Data and API changes
Added `member_profiles` (one per authenticated user; unique immutable owner ID) and `business_profiles` (one per owner; unique immutable owner ID). Both use timestamps. Registration metadata remains in the pending user until authenticated business-profile creation builds the member profile. Business logos are stored at `backend/uploads/business-logos/` under generated filenames and ignored by Git. Routes: `GET/POST/PATCH /members/me/profile`, `GET /members/:userId/profile`, `GET/POST/PATCH /members/me/business-profile`, `GET /members/:userId/business-profile` under `/api/v1`. Business-profile creation is multipart with a required logo. DTOs prevent owner ID, logo path, and verification status from being client-controlled.

## Verification and completion criteria
- [x] Backend typecheck, lint and production build pass after onboarding upload support (2026-12-13).
- [x] Unit/integration/authorization checks for changed behavior (focused service tests pass; see results below).
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
General uploads, document verification, staff review UI, and the member mobile client remain deferred. Live API/database upload behavior was not exercised. No tests were run for this onboarding change.

2026-12-13 onboarding verification: backend `npm run typecheck`, `npm run lint`, and `npm run build` pass.

## Next phase dependency
Next: implement the public directory API and listing page using only explicitly public business profiles, bounded search/filter inputs, and separately opted-in contact fields. Preserve private account and home-address fields. General media remains deferred.
