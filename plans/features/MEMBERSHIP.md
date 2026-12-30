# Membership and Entitlements — Initial Backend Slice

## Purchase UI and paid badge, 2026-12-30

The public commerce catalog also returns `providerReady` as a boolean. Member
clients show the exact order total returned by `POST /commerce/checkout`,
including any renewal credit, before opening Razorpay. `GET /membership/me`
returns `badge: "premium"` only while a Premium subscription is active and in
period. Visible peer profiles expose `membershipBadge` under the same rule.
This badge is separate from staff-reviewed business verification. Test Mode
checkout remains disabled until the deferred webhook and payment acceptance.


## Commerce and credits update, 2026-12-20

Checkout confirmation verifies the signed Razorpay response against a server-created order and independently queries captured provider status before activating premium. Signed raw-body webhooks can reconcile captures when the client closes. Checkout remains disabled by default until keys, webhook, test payment and billing details pass release review. A direct referral produces one ₹100 credit after the referred member's captured purchase passes its refund window; a later renewal consumes one credit before tax. The member website and Flutter app use the same backend purchase and refund records. See `backend/CLIENTS.md` and `plans/features/REFERRALS.md`.

## Commerce contract added 2026-12-19

The approved default price is ₹500 per month before 18% tax, with 20% off a 12-month annual purchase. The public `/api/v1/commerce/catalog` returns current pricing in INR minor units, refund days, and checkout availability. Admin `GET/PATCH /admin/commerce/settings` is super-admin/browser only, with an optimistic revision and audit snapshot. Existing orders retain their original price, tax and refund terms. Member `POST /commerce/checkout`, `GET /commerce/payments`, `POST /commerce/payments/:id/sync`, and `POST /commerce/payments/:id/refund` are owner-only. Admin `GET /admin/commerce/payments` and `POST /admin/commerce/payments/:id/refund` manage requests. Premium activation requires server-side captured payment verification. Checkout defaults disabled and live payment/refund validation remains open.

## Scope

Phase 06 started with the plan catalog and a server-side effective-membership read path. The commerce extension processes verified purchases and writes subscription snapshots. `GET /api/v1/membership/plans` lists a fixed Free baseline plus active configured plans (at most 50); `GET /api/v1/membership/me` requires an active member bearer token and returns effective tier, current subscription status, plan snapshot code/version, premium entitlements, and period end.

The Free baseline is always available and costs zero. `entitlements` in the response lists only premium capabilities; standard free capabilities are defined in the product matrix and do not need individual grants. Premium entitlements currently recognized by the service are `directory.advanced_filters`, `contact.view.premium`, and `chat.send`.

## Data and authorization

- `membership_plans` stores versioned plan catalog entries, named entitlements, status, price amount in minor currency units, currency code, and billing interval. Only `active` entries are publicly listed.
- `subscriptions` stores the account, a snapshot of the selected plan and its price/entitlements, state, and period dates. Entitlement checks use the immutable subscription snapshot and require status `active` with the current time inside the period.
- Without an active in-period premium subscription, the effective tier is Free and the response exposes no premium entitlements. Status is still reported; an active row whose period ended is returned as `expired` in the read model.
- No client can choose a user ID for `/membership/me`. Entitlement decisions belong to the backend through `MembershipService.requireEntitlement`; client state is not authorization.

## Deferred policy and functionality

Automatic renewal, grace periods, manual premium grants, final tax invoices, renewal notifications, chargeback handling, abandoned pending-order release, and provider live testing remain open. Do not grant premium access manually until an audited staff workflow exists. `past_due`, `grace`, cancellation timing and retained access after expiry need product decisions before payment launch.
