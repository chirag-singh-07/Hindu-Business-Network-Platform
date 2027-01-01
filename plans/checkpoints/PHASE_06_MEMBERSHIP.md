# Phase 06 — MEMBERSHIP

## 2026-12-30 member website rollout

Membership UI and backend active badge logic from `246a78c` were deployed to
the HBN VPS. The new release passed production builds and HBN health checks;
public catalog prices are ₹590 monthly and ₹5,664 annually including tax.
`checkoutAvailable` and `providerReady` remain false. No order or charge was
created. Signed-in payment acceptance still requires the deferred Razorpay
test webhook.


## 2026-12-30 purchase UI and active badge

Member web and Flutter show current plans, the exact prepared order total,
server-confirmed payment outcomes, payment history, status reconciliation, and
refund requests. The backend returns `badge: "premium"` from `/membership/me`
only for an active in-period Premium subscription. Visible peer profiles expose
`membershipBadge: "premium"` under the same rule. Paid membership is distinct
from staff-reviewed business verification. Checkout remains off until the test
webhook is configured and signed capture, refund, and renewal-credit paths pass
merchant acceptance. Backend typecheck, lint, build and all 84 Jest tests
passed, including active/expired badge cases. Merchant checkout acceptance
remains open.


## 2026-12-30 Test webhook deferred

The latest HBN release is live. A private test webhook secret file was prepared
on the VPS but has not been added to the backend environment or configured in
Razorpay Test Mode. The owner will configure the matching dashboard webhook
later. `PAYMENT_PROVIDER` remains disabled and the public catalog reports
`checkoutAvailable=false`. No test payment was created.

## 2026-12-30 VPS test key installation

Installed the Razorpay test key ID and secret only in
`/srv/hbn/shared/backend.env` (mode 0600), with backup
`/srv/hbn/shared/backend.env.bak-razorpay-20261230T073711Z`. The live
`PAYMENT_PROVIDER` remains unset/default disabled and there is no webhook
secret, so checkout is still off. Restarted only `hbn-api.service`; local and
public API health passed, public catalog returned `checkoutAvailable=false`,
and the landing, member login, admin login and VPS panel returned HTTP 200.
HBN API, site, member and admin services were all active afterward. No order or
payment was created. The existing web and Flutter clients need no embedded
keys: they use the backend-provided publishable key at checkout. Next: obtain
and configure a matching test webhook secret, exercise signed webhook/capture
and refund flows, then enable test checkout only after acceptance.

## 2026-12-29 Razorpay test configuration

The owner's test key ID and secret were placed in the ignored local backend
`.env` only, with the Razorpay provider selected. The member web and Flutter
checkout implementations already consume `publicKey` from the pending backend
order response, so no client key is stored or compiled. The webhook secret is
still missing and the admin checkout switch stays off. VPS SSH login was not
available from this session; live services were not changed. A read-only
Razorpay test API request returned HTTP 200 with the local credentials; no
order or charge was created. Backend typecheck, lint, build and both focused
provider tests passed. Next: configure a matching Razorpay test webhook secret
on the backend and provider dashboard,
verify signed capture/refund flows end to end, then consider enabling test
checkout through the super admin control. Never enable live checkout using
test credentials.

## 2026-12-20 VPS release check

Commit `8cecf96` was deployed to the four HBN services and production indexes were created. Live commerce catalog returned the expected ₹590 monthly and ₹5,664 annual tax-inclusive prices with `checkoutAvailable: false`. Anonymous payment and admin-referral reads returned 401. Razorpay credentials are absent on the VPS; test-mode payment, webhook, refund and referral-credit redemption remain release gates before checkout can be enabled.

## 2026-12-20 checkout and direct credit slice

Implemented signed Razorpay checkout confirmation, signed raw-body webhook handling, captured status reconciliation, member web and native Flutter checkout, and ₹100 direct-referral credit after the original payment's refund window. Credit applies before tax to a later renewal and is tracked with the source order; the admin can see aggregate states. Backend typecheck, lint, build, 43 unit tests and isolated MongoDB integration passed. Merchant test/live credentials, signed webhook delivery, real payment/refund/chargeback handling, final tax invoice, production indexes and browser/device acceptance are not verified. Keep checkout disabled until those release gates pass. See `backend/CLIENTS.md` and `plans/features/REFERRALS.md`.

## 2026-12-19 commerce implementation in progress

The owner approved ₹500/month before 18% tax, 20% off a 12-month annual purchase, a seven-day refund request window, and Razorpay as the first replaceable payment provider. A server-side commerce catalog and quote calculator, versioned admin settings, payment orders, manual provider status reconciliation, receipt data, refund requests, and staff refund processing have been added in the isolated main checkout. Checkout defaults to disabled. Gateway keys, live payment testing, legal operator/support details, and a finalized tax invoice remain open. No premium grant may be claimed as production verified yet.

## 2026-12-14 backend progress
Message access checks the active premium chat.send snapshot. No payment or grant routes. See [client contract](../../backend/CLIENTS.md).
**Status:** In progress (read-only membership catalog and effective-entitlement slice). **Depends on:** Phase 02 member auth. Billing remains gated on provider and commercial policy decisions.

## Objective
Deliver the approved scope for MEMBERSHIP. See ../ROADMAP.md, product and domain specifications. Do not mark completion until evidence is recorded.

## Scope and implementation
- [x] Confirm the unblocked read-only plan catalog and effective-entitlement scope; defer purchases and grants.
- [x] Record the Free fallback, immutable plan snapshot, entitlement evaluation, and billing-policy deferrals in ADR-004.
- [x] Implement versioned plan/subscription schemas, public plan catalog, member effective-membership endpoint, and server entitlement service.
- [x] Update feature/API/database/module/backend README and AI handoff docs.

## Files/modules
`backend/src/modules/membership/` (module, controller, service, role guard, plan/subscription schemas); `backend/src/app.module.ts`; backend module/README docs; `plans/features/MEMBERSHIP.md`; API/database docs; ADR-004; status, roadmap, changelog, AGENTS, and this checkpoint.

## Data and API changes
Added versioned `membership_plans` with unique `(code,version)` and one active version per code, plus `subscriptions` with a plan/price/entitlement snapshot and period/status fields. No backfill, plan seed, subscription write, or live database write. Added public `GET /api/v1/membership/plans` and token-derived member `GET /api/v1/membership/me`; checkout and mutation routes remain deferred.

## Verification and completion criteria
- [x] Isolated free and premium chat access checks passed. Additional entitlement boundary coverage remains open.
- [ ] Client accessibility/responsive/device checks where applicable.
- [ ] Security, failure and abuse cases reviewed.
- [x] Backend `npm run typecheck` passes.
- [x] Backend `npm run lint` passes.
- [x] Backend `npm run build` passes.
- [x] CURRENT_STATUS.md, this checkpoint, and CHANGELOG.md updated.

## Known issues
Payment provider, prices/currency, tax, renewal, grace, cancellation/refund, and manual-grant audit policy remain undefined. No plan administration, purchase, subscription writes, or premium grants are available. No tests or live database writes were run.

## Next phase dependency
Next: review effective-tier edge cases; then get provider/commercial/audit decisions before implementing checkout, webhooks, subscription mutations, or premium grants. Keep Phase 03 profile privacy and database runtime verification gates visible. This phase remains incomplete until billing, policy, and applicable client/admin requirements are evidenced or explicitly descoped.
## 2026-12-31 receipt and reminder slice

Added token-owner scoped `GET /commerce/payments/:id/receipt` for captured orders, with a no-store PDF payment record. Supplier legal name, address, GSTIN and SAC are editable only by a super admin and are snapshotted on newly created orders. Member notification reads create one durable renewal notice per subscription period at the seven-day and one-day windows, and an expiry notice after the period ends. Actual recurring payments are not configured. Tax-invoice compliance and live Razorpay webhook acceptance remain open; checkout stays disabled.

Backend typecheck, lint, build and ten focused commerce/receipt/notice tests passed. Owner-only receipt access, PDF format, public catalog supplier redaction, taxable checkout gating and stable notice keys were covered. Live payment acceptance remains open.
## 2027-01-01 purchase prompt

Member web and mobile show an optional Premium prompt after one minute only for a server-reported Free member when the commerce catalog says checkout is available. The prompt uses the server's current monthly price and leads to the existing exact-order review. Daily dismissal is local to the member's current device; no new billing or entitlement API was added. Live checkout remains disabled pending merchant acceptance.
