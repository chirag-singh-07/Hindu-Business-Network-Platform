# Phase 09 — ADVERTISEMENTS

## 2026-12-17 - Member policies

The owner approved a free pilot. Implemented immutable text campaigns, staff decisions, time windows, owner cancellation, sponsored labels, three viewer slots per UTC day, one per advertiser and deduplicated event counts. Paid inventory remains deferred. See [policy contracts](../../backend/CLIENTS.md#member-policies-and-apis).

## 2026-12-18 - Member website

Members can submit a saved draft with an idempotency UUID and UTC schedule, view their own campaign status and aggregate counts, and cancel an open request. Feed placements use the API's Sponsored label and eligibility checks; an impression is recorded only when visible and a click only on deliberate navigation. Payments and paid inventory remain unavailable.

## 2026-12-14 backend progress
Owner-scoped HTTPS destination draft creation, editing, list and deletion implemented. Provider, commercial terms and delivery policy remain open. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress. **Depends on:** prior phases and relevant product/legal decisions.

## Objective
Deliver the approved scope for ADVERTISEMENTS. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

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
