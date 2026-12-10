# Backend Module Boundaries

Keep domains isolated under `src/modules/`; create implementation only at the matching approved checkpoint. Modules should expose application services and DTOs, not direct cross-module collection writes.

- `identity`: Phase 02; account lifecycle, sessions, authorization.
- `members`: Phase 03; member/business profiles and privacy projection.
- `connections`: Phase 05 initial request/accept/reject/withdraw/remove API; directory/search remains pending.
- `membership`, `billing`: Phase 06.
- `messaging`, `notifications`: Phase 07.
- `reputation`, `reviews`, `badges`: Phase 08.
- `advertising`: Phase 09.
- `admin`, `moderation`, `privacy`: Phase 10+.

Use Mongoose schemas with explicit field validation, indexes and collection names. Add MongoDB transactions only for workflows that span documents and ensure deployment uses a replica set. The initialized modules are `health`, `identity`, `members`, `social`, and `connections`; see the relevant phase checkpoints for status and remaining work.
