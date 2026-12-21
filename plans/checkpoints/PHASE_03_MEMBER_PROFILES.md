# Phase 03 — MEMBER PROFILES

## 2026-12-20 peer profile reads

Added `GET /members/:userId/business-logo`, guarded by member auth, block checks and visible member/business profiles. It uses the existing private-file WebP normalization and no-store response headers. Added `GET /members/:userId/stats` with active-member, visible-profile and block checks; it returns visible follower/following counts and published post count without private reputation data. Focused privacy tests and final checks are recorded in Phase 12. The live peer picture returned WebP while an anonymous read returned 401; a demo peer's private contact was absent from the business projection. No schema or visibility default changed.


## 2026-12-20 business logo fix

The member's selected `.png` file contained valid JPEG bytes. Business creation previously rejected the browser's PNG MIME label even though the file decoded correctly. New uploads now validate the actual JPEG/PNG/WebP signature and decoder result, enforce 5 MiB and 25 megapixels, and store resized metadata-free WebP. The exact failing photo and four focused tests passed locally; backend typecheck, lint, build and all 47 tests passed. Release `d3b5512` is live; VPS runtime normalization and HBN health checks passed. The member's own retry remains unverified.

## 2026-12-20 fictional showcase profiles

Created ten clearly marked demo member and business profiles with city/state, descriptions, products or services and generated private logo files. Live database counts confirmed all ten profiles and logos; all ten owner profile reads passed through the API. Listing visibility is members-only; contact visibility is private; verification remains `not_submitted`. These profiles are synthetic examples, not verified businesses or public-directory listings.

## 2026-12-17 - Member policies

Profile-only review uses the submitted business fields, per-submission ID, private reason and audited decision. Material edits invalidate pending or approved submissions. No new uploads. See [policy contracts](../../backend/CLIENTS.md#member-policies-and-apis).

## 2026-12-19 - Business listing privacy controls

Added owner-controlled business listing audience (`private`, `members`, `public`) and independent contact audience with the same values. The member website business profile editor explains that public directory listing and public contact exposure require separate choices. Existing records are unchanged. Backend and member website typecheck, lint and production builds passed. No tests or live API writes were run.

## 2026-12-19 - Public directory APIs

Added public business search, detail, and logo endpoints. Directory results require `visibility=public` and an active member owner; literal search filters are bounded and escaped; pages use a 24-hex business-profile cursor. The server projects a business-profile ID, public fields, reviewed boolean, and business contacts only when independently opted into public visibility. Logo reads recheck public listing and active owner, strip image metadata through Sharp, and are no-store. Backend typecheck, lint and build pass. No endpoint tests or live database reads/writes were run.

- [x] Add the public directory, detail, and logo API controllers and projections.
- [x] Add the descending visibility cursor index for public directory paging.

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
- [x] Add anonymous directory search/detail endpoints with literal bounded filters, active-account eligibility, safe response projections, cursor pagination, and public-logo eligibility checks.

## Files/modules
`backend/src/modules/members/` (module, authenticated and public controllers, service, schemas, DTOs); `backend/src/app.module.ts`; `backend/src/modules/README.md`; `backend/README.md`; `backend/CLIENTS.md`; `plans/features/MEMBER_PROFILES.md`; `plans/architecture/API_DOCUMENTATION.md`; `plans/architecture/DATABASE_DOCUMENTATION.md`; root README, AGENTS, status, roadmap, changelog, and this checkpoint.

## Data and API changes
Added `member_profiles` (one per authenticated user; unique immutable owner ID) and `business_profiles` (one per owner; unique immutable owner ID). Both use timestamps. Registration metadata remains in the pending user until authenticated business-profile creation builds the member profile. Business logos are stored at `backend/uploads/business-logos/` under generated filenames and ignored by Git. Routes: `GET/POST/PATCH /members/me/profile`, `GET /members/:userId/profile`, `GET/POST/PATCH /members/me/business-profile`, `GET /members/:userId/business-profile`, public `GET /businesses`, `GET /businesses/:businessId`, and `GET /businesses/:businessId/logo` under `/api/v1`. Business-profile creation is multipart with a required logo. DTOs prevent owner ID, logo path, and verification status from being client-controlled.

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
Next: verify public API authorization/privacy behavior with isolated integration data when available, then implement direct referrals. Preserve private account and home-address fields. General media remains deferred.
