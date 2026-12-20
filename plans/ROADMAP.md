# Development Roadmap

00 Audit and requirements — complete.
01 Architecture, design system, backend foundation and environment setup — in progress.
02 Backend authentication and authorization — implementation in progress; cloud DB and email delivery verification remain.
03 Member registration and business profiles include profile-only review and revocation. Document verification deferred.
04 Social feed, posts, comments and media — initial text posts/comments/likes backend slice in progress; media/moderation and clients remain pending.
05 Member discovery, location filters, suggestions, blocks and connection lifecycle available.
06 Free/premium membership and subscription payments — checkout, captured-payment confirmation, webhook reconciliation, refund path and direct referral credit are implemented locally; test/live merchant acceptance, invoice details, chargebacks and production rollout remain open.
07 Direct messaging over REST and WebSocket, opt-in presence and typing, notification inbox, preferences and device registration available. External push and cross-server delivery pending.
08 Peer reviews, rating leaderboards, v1 points ledger and earned badges available. Monitor calibration.
09 Ad drafts and moderated free sponsored delivery available. Paid delivery deferred.
10 Admin overview, directories, deletion, verification decisions, pilot moderation, case review, audit, community analytics, public engagement, membership lookup, requirement review and commerce/referral reporting available locally. Live commercial acceptance remains pending.
11 Flutter/Dart mobile app integration.
12 Member website integration — member auth and workspace APIs connected, including profiles, posts, discovery, connections, chat, notifications, account controls, reputation, rankings and the free sponsored pilot. Build and external browser/API verification remain.
13 Public landing website and SEO — homepage, public business search/shareable profiles, public moderated requirements and direct referral attribution/dashboard are implemented; live/browser release checks and payment verification remain.
14 Testing, security, performance and bug fixing.
15 Production deployment and release.

Respect dependencies and do not skip gates. Each phase tracks objective, features, technical details, files, dependencies, data/API/client changes, verification, completion criteria, known issues and next phase. Update current status, relevant checkpoint and changelog at each coding-session end.

16. Standalone self-hosted VPS management panel — Phases 1–6 implemented in `vps-panel/`: authentication/dashboard, guarded server operations, logs/storage, Docker/Nginx/cron/APT, local backups/optional terminal, Ubuntu installer/update and deployment templates. Windows checks pass; production-ready status awaits Ubuntu host validation, browser/device acceptance and a recovery drill. See `architecture/ADR-005-VPS-MANAGEMENT-PANEL.md` and `checkpoints/PHASE_16_VPS_PANEL.md`.
