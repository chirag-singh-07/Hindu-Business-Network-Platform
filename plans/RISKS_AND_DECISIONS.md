# Risks and Decisions
| Topic | Current state | Decision / review |
|---|---|---|
| Stack | User selected MongoDB and Flutter; NestJS/Mongoose and Next.js retained | Adopted in `architecture/ADR-001-BACKEND-STACK.md`; Flutter SDK and local MongoDB runtime still need verification |
| Eligibility | Hindu business network identity; eligibility policy not defined | Clarify inclusive member criteria and moderation rules |
| Billing | Gateway, currency, tax, renewal, grace and cancellation undefined | Choose provider and commercial policy; qualified tax/legal review |
| Indian privacy/legal | Requirements depend on operating model and may change | Qualified legal review; consent, retention, deletion and grievance process before production |
| Public directory | Public business profiles and contact details require two independent member opt-ins; private uploads remain outside static hosting | Directory API filters inactive owners and projects business fields only. Recheck CDN/log retention and public privacy notices before production launch. |
| Verification | Profile-only review approved 2026-12-17. Super admins decide and can revoke. Material edits reset the badge. | No documents or identity certification. Resubmit after rejection. |
| Chat | History access after membership expiry undefined | Decide continuity and retention policy |
| Ads | Free sponsored pilot approved 2026-12-17 with super-admin approval and daily caps | Paid delivery, pricing, billing and independent traffic measurement deferred |
| Reputation | [v1 rules](../backend/CLIENTS.md#points-and-badges) with a 350-point cap and reversible balances | Assess collusion, fairness and calibration before broader awards |
| Referrals | Direct signup attribution and verified registration counts are available | Keep rewards disabled until paid conversion is server-verifiable and reward terms are approved; no multi-level commissions |
| Hosting | Region, provider and recovery targets unknown | Decide residency, backups, incident and RTO/RPO |
| Brand | Raster logo only; palette approximate | Obtain vector/source and validate accessible colors/fonts |
| Analytics | No event taxonomy or consent design | Choose privacy-preserving approach and definitions |
| Operations | No support/moderation staffing defined | Define escalation, response and incident ownership |
| VPS panel operations | Standalone single-host app, Phases 1–6 implemented including Docker/Nginx/cron/APT, local signed backups, optional terminal and Ubuntu installer/update. No live Ubuntu validation yet. | Keep manager operations on fixed executable/argument allowlists; terminal stays off unless enabled and runs as panel user. File access remains configured-root-only. Restore overlays data; SQLite snapshot is not live-restored. Telegram-only alerts; no SSH failure counter/email/S3. Validate sudo, PTY, service permissions, managers, backup restore, UFW preservation, TLS and resource use on target before production. |
| Networking activity | The owner chose both-member confirmation for closed-business records and city-based groups first on 2026-12-28. | Keep deal amount visible only to the two participants and staff. Do not count a proposed deal until both confirm. City groups must not be presented as exclusive BNI-style chapters. |
| City event visitors | The owner chose free verified HBN accounts for visitor registration on 2026-12-28. | No separate anonymous guest contact database. Groups are open across cities, have no chapter leaders or exclusive territories, and staff publish events and check in registered members. |
| Learning credits | The owner approved staff-reviewed member course attendance on 2026-12-28. | Members submit course title, date, duration and optional proof link. One internal credit per approved hour, capped at 10 per course; pending submissions award zero. Do not present credits as an external certification. |

Record resolved architecture decisions as dated ADRs. These are product questions, not legal advice.
## Commerce decision, 2026-12-19

Approved default terms are ₹500/month before tax, 20% annual discount, 18% tax at checkout and a seven-day refund request window. Razorpay is the first payment provider, with a replaceable provider boundary. A super admin may change future prices, refund days and official WhatsApp number. The owner approved one direct ₹100 credit toward a later renewal after the referred member's captured payment passes its refund window; no cash payout or multi-level commission. GA4 and Meta Pixel IDs are unavailable, so tracking stays off. Paid checkout is disabled by default. Legal operator identity, billing support details, final tax invoice format, chargeback and abandoned-order reconciliation, and live Razorpay credentials/testing remain release risks.
