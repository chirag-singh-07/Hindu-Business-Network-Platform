# BNI-inspired HBN networking checkpoint

## 2026-12-30 — City group reporting and reminders

- [x] Staff-only per-group counts for joined members, events, going RSVPs and
  attended check-ins, without personal details.
- [x] Staff-triggered one-time in-app reminder 1–48 hours before an active,
  published event; duplicate requests are idempotent.
- [x] Member web and Flutter inbox labels and City groups navigation.
- [x] Focused service tests, disposable replica-set HTTP test, 82 backend
  tests, web typecheck/lint/build, Flutter analysis/widget tests and Android
  debug APK passed.
- [x] Deployed `6ea3e0e` with HBN-only updater; four HBN services active and
  public endpoints healthy. No production reminder was sent because there are
  no live public city groups yet.
- [ ] Phone push and original notification sound in the app; Firebase project
  configuration and sound export are unavailable.
- [ ] Physical Android and iOS acceptance.


## 2026-12-30 VPS rollout and read-only acceptance

Release `9b5a21e` built the four HBN apps, created the new indexes and passed
HBN service health checks. Public city-group route and new member feature pages
returned HTTP 200. A fictional demo member logged in, read lead stats/sent and
received lists, networking stats/meeting and deal lists, own groups/RSVPs,
education progress/submissions and the notification inbox, then logged out.
No live test records were written. Public groups are empty, so RSVP and event
invitation behavior cannot be exercised on the live host yet. Staff read/write,
member write and physical-device acceptance remain pending. The previous code
release remains available for rollback.

## Phase 6 — Acceptance and release readiness

- [x] Disposable replica-set HTTP check for connection, lead, meeting and deal
  ownership, status transitions, privacy and reversal.
- [x] Disposable replica-set HTTP check for RSVP capacity, cancelled public
  links, owner-only cancellation notices and seen state.
- [x] Disposable replica-set HTTP check for education approval, reversal,
  private progress and decision notices.
- [x] Production index and HBN service rollout with prior code release retained.
- [ ] Signed-in live member and staff browser acceptance.
- [ ] Physical Android phone and invitation delivery checks; iOS build and
  acceptance on macOS.

Run `npm run test:networking-integration` in `backend/`. It creates a
disposable one-node replica set and synthetic accounts, then removes them.
Backend typecheck, lint, build, all 79 unit tests and the focused HTTP check
passed locally. This evidence does not cover the live VPS or client UI.

## 2026-12-28 — Business leads, initial slice

- [x] Separate business-lead model from signup referral credits and requirements.
- [x] Participant send/list/read/status API with accepted-connection and block checks.
- [x] Member website and Flutter send/track screens; staff read/flag view.
- [x] Server-side status authority and append-only history on updates.
- [x] Recipient inbox notification for new leads and personal activity counts.
- [x] Client request IDs with a unique sender/request key and safe replay.
- [ ] Signed-in live API/device/browser acceptance.
- [x] Phase 3 local one-to-one and closed-business proposal, confirmation, reversal, private totals and staff read/flag slice.
- [ ] Phase 3 signed-in API/browser/device acceptance and correction flow review.
- [x] Phase 4 local open city groups, public event pages, free-account visitor RSVP, capacity limits and staff check-in.
- [x] Public event link carries the event ID through member sign-in, registration and email verification.
- [x] Phase 4 local transactional event-cancellation in-app notice and public-link WhatsApp invitation.
- [ ] Phase 4 signed-in live API/browser/device acceptance and invitation delivery checks.
- [x] Phase 5 staff-reviewed internal learning-credit policy approved by owner.
- [x] Phase 5 local submission, approval/reversal, progress, member web/Flutter and staff review slice.
- [ ] Phase 5 signed-in live acceptance and optional push delivery policy/provider setup.
- [x] Phase 5 local in-app staff learning decision notice.

Service notice and invitation verification: backend typecheck, lint, build
and all 79 Jest tests passed; member website typecheck, lint and production
build passed; Flutter analysis, all 71 widget/unit tests and Android debug
build passed. No signed-in live,
physical-phone or iOS acceptance was run. No email or external push is sent.

Phase 4 cancellation follow-up: members can read their active/attended event
registrations with the event title and cancelled status even after staff hide
the public link. Backend 73 Jest tests, member web build, Flutter analysis,
targeted cancellation widget tests and Android debug build passed before the
Phase 5 changes.

Phase 5 local checks: backend typecheck, lint, build and all 77 Jest tests
passed; member website and admin panel typecheck, lint and production builds
passed; Flutter analysis, all 69 widget/unit tests and Android debug APK build
passed. No signed-in live, physical-phone or iOS acceptance was run.

Verification: backend typecheck, lint, build and 62 Jest tests passed. Member
website and admin panel typecheck, lint and production builds passed. Flutter
analysis, 64 widget/unit tests and Android debug APK build passed. Signed-in
live MongoDB/API, browser and physical-device acceptance and iOS build were
not run. The local test environment emitted a nonfatal PowerShell npm profile
access warning; all reported checks exited successfully.

Phase 3 verification: backend typecheck, lint, build and all 68 Jest tests
passed; member website and admin panel typecheck, lint and production builds
passed; Flutter analysis, all 66 tests and the Android debug APK build passed.
No live signed-in or iOS acceptance was run.

Phase 4 verification: backend typecheck, lint, build and all 72 Jest tests
passed. Landing, member website and admin panel production builds passed.
Flutter analysis, all 67 tests and Android debug APK build passed. Signed-in
live API/browser/device acceptance and iOS build were not run.

No external contact fields are stored. Staff flags do not alter member-reported outcomes. A `won` status is a recipient report, not verified revenue. This does not award signup referral credit.

Phase 3 rules: a meeting counts only after its peer confirms. A closed-business
record requires a won lead, is proposed by the seller, and counts only after
the referrer confirms. Amounts are before tax, stored in INR minor units, and
returned only to participants and admin staff. Either participant may reverse
a confirmed record with a reason; a replacement proposal can then be made.
The amount is self-reported and member-confirmed, not a payment transaction.
