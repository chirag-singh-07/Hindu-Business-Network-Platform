# Direct referral contract

## Attribution

An active member receives one unique 20-character hexadecimal referral code. New accounts receive a code during registration; older active accounts receive one when they first open `/member/referrals`. A signup URL uses `/register?ref=<code>`. The member website validates the query value for shape and submits it as optional `referralCode` in `POST /auth/register`.

The API accepts a referral only when its code belongs to an active member account. It stores a single `referredBy` member reference on the account. Pending accounts do not count; the count becomes one after email verification makes the account active. Registration retries cannot replace an existing attribution. Attribution is direct only.

## Member privacy and API

`GET /referrals/me` requires an active member bearer token. The response contains the caller's code, aggregate verified direct registration count, and a reward status. Neither the code nor referrer relationship is included in peer-facing profile projections. The response does not identify referred accounts or expose their PII.

## Rewards

Referral rewards are not active. Paid membership and payment success must be verifiable server-side and reward terms approved before any reward eligibility, ledger or grant is implemented. There are no multi-level commissions.

## Limits and follow-up

Email verification is the current meaning of a verified registration. It does not prove a distinct human or paid conversion. Review abuse controls and eligibility rules before launching rewards. Existing user records need no backfill; code generation is lazy for older members. Production indexes are declared in the Mongoose schema and must be applied before rollout.
