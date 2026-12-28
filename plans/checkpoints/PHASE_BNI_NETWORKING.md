# BNI-inspired HBN networking checkpoint

## 2026-12-28 — Business leads, initial slice

- [x] Separate business-lead model from signup referral credits and requirements.
- [x] Participant send/list/read/status API with accepted-connection and block checks.
- [x] Member website and Flutter send/track screens; staff read/flag view.
- [x] Server-side status authority and append-only history on updates.
- [x] Recipient inbox notification for new leads and personal activity counts.
- [x] Client request IDs with a unique sender/request key and safe replay.
- [ ] Signed-in live API/device/browser acceptance.
- [ ] Phase 3 one-to-ones and closed-business records.
- [ ] Phase 4 groups, visitors and events after chapter/city policy decision.
- [ ] Phase 5 education policy and optional push delivery.

Verification: backend typecheck, lint, build and 62 Jest tests passed. Member
website and admin panel typecheck, lint and production builds passed. Flutter
analysis, 64 widget/unit tests and Android debug APK build passed. Signed-in
live MongoDB/API, browser and physical-device acceptance and iOS build were
not run. The local test environment emitted a nonfatal PowerShell npm profile
access warning; all reported checks exited successfully.

No external contact fields are stored. Staff flags do not alter member-reported outcomes. A `won` status is a recipient report, not verified revenue. This does not award signup referral credit.
