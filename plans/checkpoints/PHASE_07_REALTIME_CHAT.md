# Phase 07 — REALTIME CHAT

## 2026-12-17 - Shared API

Added live member commands, receipt hints, after pagination, opt-in typing and presence, alert inbox and preferences, and expiring device registrations. Push provider and cross-instance publication remain open. See [client contracts](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-18 - Member website live chat

The member website authenticates /live with its in-memory bearer token, joins the selected accepted connection, refreshes REST history on message and receipt hints, and displays presence/opt-in typing. Message history, sending, and receipts remain on REST. Browser push token creation is not offered without a configured push provider.

## 2026-12-17 - Mobile messaging and navigation

Flutter uses the existing REST inbox, connections, peer display names, history, text sends and read receipts. An active foreground thread marks visible incoming messages read. Inbox previews leave them unread. The first inbox page refreshes every 30 seconds and a thread near the latest messages checks every 12 seconds. Search filters loaded data. Retries reuse the UUID for unchanged drafts. Mock tests cover restrictions, keyboard layout, paging, search, receipt visibility and retry. Live messaging between premium connections and native iOS testing remain pending. No test messages were sent to members.

## 2026-12-14 backend progress
Implemented direct message history, deduplicated sends, receipts, unread counts, summaries and authenticated WebSocket hints. Offline push, preferences, typing and presence remain open. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress. **Depends on:** prior phases and relevant product/legal decisions.

## Objective
Deliver the approved scope for REALTIME CHAT. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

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
