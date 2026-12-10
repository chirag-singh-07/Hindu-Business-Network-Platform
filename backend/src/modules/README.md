# Backend Module Boundaries

Keep domains isolated under `src/modules/`; create implementation only at the matching approved checkpoint. Modules should expose application services and DTOs, not direct cross-module collection writes.

- `identity`: Phase 02; account lifecycle, sessions, authorization.
- `members`: Phase 03; member/business profiles and privacy projection.
- `social`: Phase 04 initial public/member feed, posts, comments, and reactions.
- `connections`: Phase 05 initial request/accept/reject/withdraw/remove API; directory/search remains pending.
- `directory`, `connections`: Phase 05.
- `membership`: Phase 06 initial read-only catalog/effective-entitlements API; billing and plan administration remain pending.
- `billing`: Phase 06 after payment-provider and commercial policy decisions.
- `messaging`, `notifications`: Phase 07.
- `reputation`, `reviews`, `badges`: Phase 08.
- `advertising`: Phase 09.
- `admin`, `moderation`, `privacy`: Phase 10+.

Use Mongoose schemas with explicit field validation, indexes and collection names. Add MongoDB transactions only for workflows that span documents and ensure deployment uses a replica set. The initialized modules include `health`, `identity`, `members`, `social`, `connections`, and `membership`; see the relevant phase checkpoints for status and remaining work.
