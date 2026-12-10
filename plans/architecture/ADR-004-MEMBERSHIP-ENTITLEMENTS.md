# ADR-004 — Membership Entitlement Read Model

**Status:** Adopted for the initial Phase 06 backend slice. **Date:** 2026-12-10.

## Context

Product requirements define a Free baseline and configurable Premium entitlements. Payment provider, price/currency/tax, renewal, grace, cancellation, refund, and manual-grant audit policies remain undecided.

## Decision

- Implement versioned plan and subscription schemas with a snapshot of plan code/version/tier/entitlements/price/currency/interval on each subscription.
- Expose only active plans in a bounded read-only catalog and expose each member's effective tier/entitlements through a token-derived endpoint.
- The Free tier is the fallback. Premium entitlements apply only to an active subscription whose current period includes the present time.
- Provide a server-side `MembershipService.requireEntitlement` primitive for premium-gated features; client state never grants access.
- Defer checkout, webhook handling, subscription writes, manual grants, and plan administration until billing and audit policies are approved.

## Consequences

The initial API is safe to use before payment integration and does not publish fabricated commercial terms. Premium access cannot be purchased or granted through this slice. A future billing implementation must use idempotent verified events and audited state transitions; grace/cancellation and refund semantics must be decided first.
