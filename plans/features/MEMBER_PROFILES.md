# Phase 03 — Member and Business Profiles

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
| POST | `/members/me/business-profile` | Create a business profile and required logo using authenticated `multipart/form-data`; onboarding creates the member profile from verified signup details when needed. |
| PATCH | `/members/me/business-profile` | Update supplied business profile fields only. |
| GET | `/members/:userId/business-profile` | Read another member's visibility-filtered business profile. |

## Data and privacy

- `member_profiles` stores full name, phone, street address and postal code (excluded by default from Mongoose queries), display name, headline, bio, coarse city/state/country location, profile visibility, and location visibility. These personal address/contact fields are owner-only. Peer projections expose display name, headline, and bio; coarse location appears only when its visibility is `members`.
- `business_profiles` stores business name/type (including product-based/service-based), industry/category, description, website, a bounded products/services list, coarse location, owner-only street address/postal code/contact details/GSTIN, a server-generated logo filename, visibility, and verification status.
- Business contact email, phone, and GSTIN are excluded by default from Mongoose queries. Contact details are returned to other active members only when the owner sets contact visibility to `members`; GSTIN is owner-only. Account email and credentials are never part of profile responses.
- Profile and business visibility can be `members` or `private`; private profiles are returned as not found to other members. Profile verification status is server-managed and cannot be submitted or changed through member DTOs.
- Peer profile reads additionally require the owner account to still exist with the `member` role and `active` status. Suspended, pending-verification, deleted, or role-changed owners receive the same not-found response as private or missing profiles.
- Unique `userId` indexes enforce one member profile and one business profile per account. Services validate IDs and return explicit response objects; no raw user or Mongoose document is exposed.

## Deferred

Business logo storage is approved for this onboarding flow only: authenticated multipart upload, PNG/JPEG/WebP detected by file signature, maximum 5 MiB, UUID filenames, mode-restricted files under ignored `backend/uploads/business-logos/`, and no public static serving. The filename is not a client-controlled path. General avatars, feed media, business-document verification/reviewer workflow, profile search/directory, connections-aware contact sharing, and admin edits remain deferred.
