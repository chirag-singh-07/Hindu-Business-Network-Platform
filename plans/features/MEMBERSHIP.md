# Membership and Entitlements — Initial Backend Slice

## Commerce contract added 2026-12-19

The approved default price is ₹500 per month before 18% tax, with 20% off a 12-month annual purchase. The public `/api/v1/commerce/catalog` returns current pricing in INR minor units, refund days, and checkout availability. Admin `GET/PATCH /admin/commerce/settings` is super-admin/browser only, with an optimistic revision and audit snapshot. Existing orders retain their original price, tax and refund terms. Member `POST /commerce/checkout`, `GET /commerce/payments`, `POST /commerce/payments/:id/sync`, and `POST /commerce/payments/:id/refund` are owner-only. Admin `GET /admin/commerce/payments` and `POST /admin/commerce/payments/:id/refund` manage requests. Premium activation requires server-side captured payment verification. Checkout defaults disabled and live payment/refund validation remains open.

## Scope

Phase 06 starts with the plan catalog and a server-side effective-membership read path. It does not process purchases or create subscriptions. `GET /api/v1/membership/plans` lists a fixed Free baseline plus active configured plans (at most 50); `GET /api/v1/membership/me` requires an active member bearer token and returns effective tier, current subscription status, plan snapshot code/version, premium entitlements, and period end.

The Free baseline is always available and costs zero. `entitlements` in the response lists only premium capabilities; standard free capabilities are defined in the product matrix and do not need individual grants. Premium entitlements currently recognized by the service are `directory.advanced_filters`, `contact.view.premium`, and `chat.send`.

## Data and authorization

- `membership_plans` stores versioned plan catalog entries, named entitlements, status, price amount in minor currency units, currency code, and billing interval. Only `active` entries are publicly listed.
- `subscriptions` stores the account, a snapshot of the selected plan and its price/entitlements, state, and period dates. Entitlement checks use the immutable subscription snapshot and require status `active` with the current time inside the period.
- Without an active in-period premium subscription, the effective tier is Free and the response exposes no premium entitlements. Status is still reported; an active row whose period ended is returned as `expired` in the read model.
- No client can choose a user ID for `/membership/me`. Entitlement decisions belong to the backend through `MembershipService.requireEntitlement`; client state is not authorization.

## Deferred policy and functionality

No prices, currency, billing interval, payment gateway, tax treatment, renewal, grace, cancellation/refund behavior, or premium plan catalog entries have been invented. Purchase/checkout, signed payment webhooks, subscription writes, admin plan management/manual grants, audit history, invoices, notifications, and client UI remain deferred. Do not grant premium access manually until an audited staff workflow exists. `past_due`, `grace`, cancellation timing, overlapping subscriptions, and retained access after expiry need product decisions before payment launch.
