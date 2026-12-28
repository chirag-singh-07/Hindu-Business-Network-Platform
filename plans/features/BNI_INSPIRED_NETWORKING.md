# BNI-inspired networking plan for HBN

This is a feature inventory and build order, not a plan to copy another app's
branding or chapter rules. HBN signup referral codes and ₹100 paid-renewal
credit are separate from member-to-member business leads.

## Phase 1 — Existing backend features in the Flutter app

Connection requests, reviews, in-app notifications/preferences, city/state
member filters and public business QR sharing are implemented locally.
Backend and Flutter automated checks pass. Signed-in phone, live backend and
iOS acceptance remain open. Review eligibility is the existing accepted
connection rule; city/state search uses the existing Premium entitlement.

## Phase 2 — Business lead referrals

Build a separate lead-referral collection and member API with sender and
recipient derived from authenticated member IDs, validated minimal lead
details without a third party's contact, a single current
status and append-only status history. The recipient can accept, contact,
close or mark no sale; the sender can see safe progress without unrelated
contact fields. Include pagination, rate limits, duplicate handling, block
and account-state checks, notification events, member web/Flutter screens,
staff case tools and activity counts. Keep this separate from registration
reward eligibility and money movement.

Phase 2 initial slice is now local: `/business-leads` supports sending to an
accepted connection, participant-only sent/received lists, detail reads, and
guarded status transitions with append-only history. Member web and Flutter
can send and track, see personal counts, and receive an inbox alert for a new
lead. Staff can read and flag/clear cases with a reason. No third-party contact
field is stored. Client request IDs make retries idempotent per sender. Live
acceptance remains. A `won` status does not verify revenue.

## Phase 3 — One-to-ones and closed business

Add meeting logs for two members with date, notes visibility and correction
rules. Add Thank You for Closed Business records linked to eligible activity
with private amount visibility, correction/reversal history and anti-abuse
review. Show personal totals without exposing another business's revenue.

Initial local slice: accepted connections can propose a dated one-to-one
meeting, which counts only after the other member confirms. A seller can
propose a private pre-tax INR amount for a lead they marked won; the referrer
must confirm before it counts in the seller's private totals. Either member
can reverse a confirmed record with a reason. Reversed records remain in the
history and a corrected record may be proposed. Member web, Flutter and admin
views are connected locally. Staff can flag deals without changing outcomes.
No payment or referral reward is issued by these activity records. Live
browser/device acceptance remains.

## Phase 4 — Local groups, visitors and events

The owner chose open city-based groups, not formal chapters. Any active member
may join more than one group; there are no assigned leaders or territories in
this first version. Staff create, pause, and publish groups and events.
Visitors register using a free email-verified HBN account; no separate guest
contact database is collected. Public shareable group and event pages let
visitors explore before registration. Event capacity is reserved in a MongoDB
transaction, and staff check in registered members. Member web and Flutter
offer discovery, joining, and RSVP. A public event link carries its event ID
through member sign-in, registration and email verification before RSVP.
Member registration lists retain cancelled event details and label the
cancellation in web and mobile views. Staff cancellation also creates a
durable in-app notice for each registered attendee. Member event cards share
the public registration page through WhatsApp. Campaign invitations,
calendar export, recurring events, and live acceptance remain future work.

## Phase 5 — Education and delivery

The owner approved staff-reviewed course attendance. Members submit a title,
completion date, 1–10 hours and optional HTTPS proof link. Pending and
rejected records earn zero; staff approval awards one internal credit per
hour, and a reasoned reversal removes the credits while preserving history.
Member web, Flutter and admin review screens are connected locally. This is
not an external certification. Staff learning decisions create an in-app
notice for the member. Add device push only after provider credentials,
consent, token lifecycle, delivery/retry and privacy rules are ready. The
in-app inbox remains usable without push.

## Phase 6 — Acceptance and release readiness

A focused disposable replica-set HTTP check now exercises connected-member
business leads, meeting confirmation, private closed-business totals and
reversal, event seat limits and cancellation notices, and staff learning
approval/reversal. It checks member/staff access boundaries with synthetic
accounts. Live VPS rollout, signed-in browser and device acceptance, and
external push/provider policy remain open. No new paid or external
certification claims are implied by the isolated check.
