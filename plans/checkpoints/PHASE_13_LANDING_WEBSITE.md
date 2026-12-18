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
- [ ] Build the public opt-in business directory, shareable profile routes, filters, and WhatsApp sharing after the homepage review.
- [ ] Implement direct referral attribution and dashboard; defer reward grants until paid conversion can be server-verified and terms are set.
- [x] Confirm phase requirements, owners and dependencies.
- [x] Design implementation and record material decisions (ADR).
- [x] Implement the public informational landing page and link free-account CTAs to the existing member registration; paid subscriptions remain unavailable.
- [x] Update affected product/technical documentation; no API/schema changes.

## Files/modules
`website/src/app/` (layout, landing page, styles, robots, sitemap), `website/src/components/` (header and motion), `website/public/` (logo and favicon), website package/configuration/README, `deploy.sh`, `VPS-DEPLOYMENT.txt`, and current status/changelog documentation.

## Data and API changes
No API/schema changes in the homepage slice. The contact action reads `NEXT_PUBLIC_HBN_WHATSAPP_NUMBER`; an invalid or empty value hides it. `NEXT_PUBLIC_MEMBER_SITE_URL` points the signup CTA to the member app.

## Verification and completion criteria
- [ ] Unit/integration/authorization checks for changed behavior.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
The homepage and opt-in controls have typecheck, lint and build evidence, but browser/device review is pending. Public business listings and referral tracking are not implemented in this slice. The WhatsApp contact button stays hidden until HBN configures a real public contact number.

## Next phase dependency
Record completed gates, outstanding issues and explicit next task. This phase remains incomplete until all applicable criteria are evidenced.
