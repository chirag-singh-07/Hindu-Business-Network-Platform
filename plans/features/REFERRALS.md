# Direct referral contract

## Attribution

An active member receives one unique 20-character hexadecimal referral code. New accounts receive a code during registration; older active accounts receive one when they first open `/member/referrals`. A signup URL uses `/register?ref=<code>`. The member website validates the query value for shape and submits it as optional `referralCode` in `POST /auth/register`.

The API accepts a referral only when its code belongs to an active member account. It stores a single `referredBy` member reference on the account. Pending accounts do not count; the count becomes one after email verification makes the account active. Registration retries cannot replace an existing attribution. Attribution is direct only.

## Member privacy and API

`GET /referrals/me` requires an active member bearer token. The response contains the caller's code, aggregate verified direct registration count, and a reward status. Neither the code nor referrer relationship is included in peer-facing profile projections. The response does not identify referred accounts or expose their PII.

## Rewards

The owner approved a fixed ₹100 credit for a direct referral's next paid renewal. A credit is created only from a captured, provider-reconciled membership payment by an active referred member with an active referrer. It becomes available after the source order's refund window ends. One credit is reserved per checkout after the referrer has a previous retained paid purchase; it reduces the renewal subtotal before tax. A failed provider order releases the reservation. A completed purchase redeems it. A refund request on the source purchase revokes an unspent credit; a completed refund on the referrer's purchase restores the spent credit. A referral's first refunded purchase can be replaced by a later eligible paid purchase. No cash payout or multi-level commission exists.

`GET /referrals/me` adds paid, pending, available, redeemed and credit-total aggregates, without referred identities. Super admins can view aggregate credit counts at `GET /admin/commerce/referrals` and linked credit records at `GET /admin/commerce/referrals/list`. Pending checkout reservations remain attached to the payment order until it is settled or staff reconcile it; members can resume or check the order in billing. Chargeback events and abandoned provider orders require operational reconciliation before rewards are production ready.

## Limits and follow-up

Email verification is the current meaning of a verified registration. It does not prove a distinct human. Review abuse controls, chargebacks and provider reconciliation before enabling checkout. Existing user records need no backfill; code generation is lazy for older members. Production indexes are declared in the Mongoose schema and must be applied before rollout.
