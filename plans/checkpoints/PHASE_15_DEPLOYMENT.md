# Phase 15 — DEPLOYMENT

## 2026-12-19 - Public site environment
`deploy.sh` optionally copies `/srv/hbn/shared/website.env` into the public website release at build time and sets the production member-site URL. `website/.env.example` leaves the HBN WhatsApp number blank by default; the contact action stays hidden until a real number is configured. The VPS guide documents this file. The VPS has not been updated because SSH authentication is unavailable from the current environment.

## 2026-12-14 - Docker-free VPS release workflow

See VPS-DEPLOYMENT.txt. Deploy as hbn with ./deploy.sh from /srv/hbn/repo on main. The script builds separate releases, preserves shared uploads, creates missing indexes and restarts four user systemd units with readiness checks and code rollback. Existing Nginx routes hindubusinessnetwork.in to loopback 3000, members to 8080, admin to 8443 and api to 5000 after the operator installs the supplied configuration. Member and admin API requests use same-origin proxies to preserve host-only CSRF and refresh cookies. Local development ports are unchanged.

All four typechecks, lints and production builds passed locally. Verified the built sitemap, sign-in link, API URLs and upstream mappings. Backend 35 unit tests and isolated integration passed. Production index initialization passed twice on an isolated replica set. Bash syntax, simulated port collision and health rollback passed. No production accounts or bootstrap were needed. Windows verification did not exercise Linux systemd, nginx -t, DNS, certificates, real email, existing VPS databases or a live deployment. Next, follow the guide on the VPS and verify those items before launch.


## 2026-12-14 backend progress
Added BIND_HOST for loopback previews. Hosting, certificates, replica set setup, production index creation and backup/retention review are pending. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress. **Depends on:** prior phases and relevant product/legal decisions.

## Objective
Deliver the approved scope for DEPLOYMENT. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [ ] Confirm phase requirements, owners and dependencies.
- [ ] Design implementation and record material decisions (ADR).
- [ ] Implement only approved backend, data/API, client and admin scope for this phase.
- [ ] Update affected product/technical documentation and API/schema contracts.

## Files/modules
See backend/src/modules/community, backend/src/modules/admin and backend/scripts/integration.cjs.

## Data and API changes
See the API and database documentation in plans/architecture.

## Verification and completion criteria
- [ ] Unit/integration/authorization checks for changed behavior.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [ ] Build/release evidence and known issues recorded.
- [ ] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
None established; update with evidence.

## Next phase dependency
Record completed gates, outstanding issues and explicit next task. This phase remains incomplete until all applicable criteria are evidenced.
