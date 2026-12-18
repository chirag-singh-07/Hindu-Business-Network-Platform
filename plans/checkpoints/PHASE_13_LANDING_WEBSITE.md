# Phase 13 — LANDING WEBSITE
**Status:** Existing landing foundation is implemented; Phase 1 conversion improvements are in progress. Homepage now leads to free registration and labels later-phase opportunities. **Depends on:** prior phases and relevant product/legal decisions.

## Objective
Deliver the approved scope for LANDING WEBSITE. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Audit homepage claims against current member auth/profile APIs and preserve the existing HBN editorial theme.
- [x] Update the hero, free registration CTAs, honest feature status, opportunity preview, and membership summary.
- [x] Add an optional WhatsApp contact action that remains hidden unless the official business number is configured.
- [x] Document public-site environment configuration for local and VPS builds.
- [x] Add separate member controls for opting a business into public listing and opting business contact details into public display; no listing is public by default through migration.
- [x] Add a responsive public directory with business-name, city, state, industry, and category search; owner-opted public contact actions; shareable business detail pages and WhatsApp sharing.
- [x] Add runtime server-only API configuration and a guarded logo proxy so private upload storage is never static.
- [x] Build the public opt-in business directory, shareable profile routes, filters, and WhatsApp sharing.
- [ ] Implement direct referral attribution and dashboard; defer reward grants until paid conversion can be server-verified and terms are set.
- [x] Confirm phase requirements, owners and dependencies.
- [x] Design implementation and record material decisions (ADR).
- [x] Implement the public informational landing page and link free-account CTAs to the existing member registration; paid subscriptions remain unavailable.
- [x] Update affected product, API/schema, deployment, and website documentation.

## Files/modules
`website/src/app/` (landing page, public directory and business detail routes, logo proxy, styles, robots, sitemap), `website/src/components/` (header and motion), `website/src/lib/public-businesses.ts`, `website/public/` (logo and favicon), website configuration/README, `deploy.sh`, `deploy/hbn-site.service`, `VPS-DEPLOYMENT.txt`, backend member-profile module/contracts, and project handoff docs.

## Data and API changes
The backend exposes public, bounded search/detail/logo routes only for explicitly public profiles on active accounts. Public business contacts require separate public visibility. `HBN_API_BASE_URL` is server-only; `/api/businesses/:id/logo` in Next proxies allowlisted image content from the private API upload route. The homepage contact action still reads `NEXT_PUBLIC_HBN_WHATSAPP_NUMBER`; an invalid or empty value hides it. `NEXT_PUBLIC_MEMBER_SITE_URL` points registration CTAs to the member app.

## Verification and completion criteria
- [ ] Unit/integration/authorization checks for changed behavior.
- [x] Backend and website typecheck, lint, and production builds passed for this slice.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
Directory and profile pages need responsive/browser review and live API behavior verification after VPS release. Referral tracking remains unimplemented. The HBN floating contact button stays hidden until HBN configures a real public contact number.

## Next phase dependency
Implement direct referral attribution and its member dashboard, withholding rewards until a successful paid conversion can be verified. Complete device/browser and deployed API checks for the public directory before marking Phase 1 complete.
