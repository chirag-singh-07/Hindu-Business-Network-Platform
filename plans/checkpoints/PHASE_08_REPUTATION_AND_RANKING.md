# Phase 08 — REPUTATION AND RANKING

## 2026-12-17 - Member policies

Added v1 points reconciliation on owner reads, signed balance deltas, component breakdowns, a 350-point ceiling and earned badges. The leaderboard calculates rating badges over the visible period. Paid membership has no scoring weight. See [policy contracts](../../backend/CLIENTS.md#member-policies-and-apis).

## 2026-12-17 - Shared API

The preliminary monthly and all-time lists use retained peer ratings with a three-review minimum. Owner stats include the current premium badge. Scoring and other award criteria remain undecided. See [client contracts](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-18 - Member website

Added owner-only post/follower/following counts, points and badges, cursor-paginated point history, and monthly/all-time rankings. The UI displays the server result and does not calculate entitlements, points or rating eligibility locally.

## 2026-12-14 backend progress
Implemented one review per accepted peer, withdrawal, visibility-filtered averages and subject reports. Ranking, ledger, badges and appeal rules remain open. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress. **Depends on:** prior phases and relevant product/legal decisions.

## Objective
Deliver the approved scope for REPUTATION AND RANKING. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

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
