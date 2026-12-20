# Phase 03 — Member and Business Profiles

## Approved review policy, 2026-12-17

The [profile-only review API](../../backend/CLIENTS.md#business-profile-review) supersedes the original review deferral. Super admins review existing business details and the supplied website. No document storage or legal identity check. Decisions are private to the applicant and reviewers apart from the existing peer status field. Edits invalidate the current review except for visibility preferences. Rejected and revoked applicants can resubmit.

## Scope

The first Phase 03 slice establishes server-owned member and business profile records for authenticated, active members. All routes require a member-role access token. Profile ownership always comes from the access-token subject; clients cannot choose or change `userId`.

Implemented routes (base `/api/v1`, all require `Authorization: Bearer <accessToken>`):

| Method | Route | Purpose |
|---|---|---|
| GET | `/members/me/profile` | Read the signed-in member's profile; returns `null` before creation. |
| POST | `/members/me/profile` | Create the signed-in member profile. |
| PATCH | `/members/me/profile` | Update supplied member profile fields only. |
| GET | `/members/:userId/profile` | Read another member's visibility-filtered profile. |
| GET | `/members/me/business-profile` | Read the signed-in member's business profile; returns `null` before creation. |
| POST | `/members/me/business-profile` | Create a business profile after a member profile exists. |
| PATCH | `/members/me/business-profile` | Update supplied business profile fields only. |
| GET | `/members/:userId/business-profile` | Read another member's visibility-filtered business profile. |

## Data and privacy

- `member_profiles` stores full name (excluded by default from Mongoose queries), display name, headline, bio, coarse city/state/country location, profile visibility, and location visibility. Public-to-members projections expose display name, headline, and bio; location appears only when its visibility is `members`. Full name is owner-only.
- `business_profiles` stores the business name/type, industry/category, description, website, a bounded products/services list, coarse location, contact details, GSTIN, visibility, and verification status.
- Business contact email, phone, and GSTIN are excluded by default from Mongoose queries. Contact details are returned to other active members when contact visibility is `members` or `public`; GSTIN is owner-only. Account email and credentials are never part of profile responses.
- Member-profile visibility remains `members` or `private`. Business-profile visibility additionally supports `public`; this is a separate owner opt-in for the planned public business directory. Public listing does not make contact details public: contact visibility must separately be set to `public`. Existing profiles are not changed by adding the option. Profile verification status is server-managed and cannot be submitted or changed through member DTOs.
- Anonymous `GET /businesses` and `GET /businesses/:businessId` return only explicitly public business profiles belonging to active member accounts. Search covers business name, city, state, industry, and category with escaped literal filters and cursor pagination. Business-profile IDs support shareable URLs; no member account ID is exposed. Public contact fields are conditionally projected only with a second public contact opt-in. Private business logos are delivered through an endpoint that rechecks listing and account eligibility; uploads are not statically served. `reviewed` means profile-content review only, not legal identity or tax certification.
- Business logo creation checks actual JPEG/PNG/WebP bytes and decoded format, not the filename or browser MIME label. Uploads are limited to 5 MiB and 25 megapixels, resized to 1000 pixels per side, re-encoded as WebP without metadata and stored privately. Older logo files remain readable through the existing eligibility-checked endpoint.
- Peer profile reads additionally require the owner account to still exist with the `member` role and `active` status. Suspended, pending-verification, deleted, or role-changed owners receive the same not-found response as private or missing profiles.
- Unique `userId` indexes enforce one member profile and one business profile per account. Services validate IDs and return explicit response objects; no raw user or Mongoose document is exposed.

## Deferred

Media uploads/avatar storage, business-document verification and reviewer workflow, profile search/directory, connections-aware contact sharing, and admin edits are not part of this slice. The admin panel has a Members directory UI preview only; it does not call member-scoped routes. A separate staff-authorized API, response projection, and access policy are required before admin directory data or edits are added. Storage, verification evidence, eligibility, and reviewer policies need decisions before those features.
