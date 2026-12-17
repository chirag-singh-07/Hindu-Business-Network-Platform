# Phase 05 — CONNECTIONS

## 2026-12-17 - Shared API

Discovery suggestions exclude existing follows and open relationships. Advanced city and state filters check the entitlement and public-to-members location setting. See [client contracts](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-14 - Following and directory

Member-only following, followers and relationship summaries are connected to Explore. Integration checks cover duplicate follows, private targets, blocking and visibility. See backend/CLIENTS.md for the API contract.

## 2026-12-14 backend progress
Directory queries filter private, inactive and blocked peers. Blocks remove connections and prevent new requests. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress (initial backend connection lifecycle slice). **Depends on:** Phase 02 member auth and Phase 03 member profiles; directory/search remains gated on profile privacy review.

## Objective
Deliver the approved scope for CONNECTIONS. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Add member website lists for accepted, incoming, and outgoing connections using the authenticated API and privacy-filtered profile projections.
- [x] Add client actions for accepting/rejecting incoming requests, withdrawing outgoing requests, and removing accepted connections.
- [x] Confirm an initial connection request lifecycle from the product requirements and API contract; directory policy remains open.
- [x] Record canonical-pair, state transition, authorization, response-projection, and history decisions in ADR-003.
- [x] Implement initial backend request, accept, reject, withdraw, list, and remove operations.
- [x] Update API, schema, feature, module, backend README, and AI handoff documentation.
- [x] Harden cursor parsing to reject malformed/non-canonical cursors before MongoDB reads.
- [x] Require request withdrawal to match both requester ownership and pair participation.
- [x] Add tests for malformed cursors, incoming-only acceptance, requester-only withdrawal, active target eligibility, and keyset filtering.

## Files/modules
`backend/src/modules/connections/` (controller, service, role guard, DTOs, schema); `backend/src/app.module.ts`; backend module/README docs; `plans/features/CONNECTIONS.md`; API/database docs; ADR-003; status, roadmap, changelog, AGENTS, and this checkpoint.

## Data and API changes
Added `connections` with canonical `memberAId`/`memberBId`, `requestedById`, current state, request/response timestamps, and created/updated timestamps. A unique pair index prevents duplicate relationships; per-side/status/cursor indexes support bounded lists. No backfill or live database writes. The endpoints are documented in `plans/features/CONNECTIONS.md`. Terminal state reuse means no full action history is retained; retention/audit policy remains open.

## Verification and completion criteria
- [x] Unit/authorization/cursor checks for changed behavior (see verification below).
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [x] Backend `npm run typecheck` passes.
- [x] Backend `npm run lint` passes.
- [x] Backend `npm run build` passes.
- [x] Build evidence and known issues recorded.
- [x] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
Phase 03 profile privacy/authorization and Phase 04 feed reviews remain incomplete. Directory search/recommendations, mutual connections, block/report, connection-aware contact sharing, notifications, and immutable relationship history are deferred. MongoDB runtime readiness is not established; no live writes were performed. Phase 05 hardening verification: backend typecheck, lint, production build, and Jest pass (4 suites, 27 tests). The initial member client uses only existing routes; live browser/API verification remains pending.

## Next phase dependency
Next: review Phase 03/04 privacy and authorization gates, then define directory discoverability/search filters and relationship-history retention before expanding Phase 05. This phase remains incomplete until directory requirements, applicable security verification, and client integration are evidenced or explicitly descoped.
