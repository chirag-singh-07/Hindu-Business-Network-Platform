# Admin API integration

The panel uses the existing white/stone and amber semantic theme in light and dark modes. New workspaces share cards, dialogs, fields and the authenticated request helper.

## Connected sections

- Requirements lists pending and decided business opportunities and records an approval/rejection reason before publication. Billing shows configurable prices, captured payments/refund requests, and aggregate plus paged direct referral credit records. Checkout remains disabled until gateway setup and acceptance checks pass.

- Overview, member and business directories, messaging analytics, posts and replies, reviews, memberships, personal ad drafts, reports and audit retain their existing API connections.
- Verification adds the pending, verified and rejected review queues. Super admins can approve, reject or revoke with an applicant-facing reason.
- Campaigns lists free pilot advertisements, schedules and served/impression/click counts. Actions submit the revision supplied by the server. Refresh after a stale decision.
- Staff access lists staff accounts and active sessions. Eligible administrators can be suspended, restored or signed out with a reason. Protected accounts have no action controls.
- Member details includes the member summary, active sessions and access controls.
- Deletion requests displays the member's request and details before explicit confirmation of permanent deletion.
- Capabilities controls privileged navigation. Ordinary admins retain the business status tracker. All authorization remains enforced by the backend.

The request helper includes browser headers and cookies, retries once after a 401 through the shared session refresh mechanism and displays server errors. Confirmation dialogs require reasons where applicable, prevent duplicate submission and stay open on errors. Lists support cursor pagination and refresh after writes.

## Browser verification

Build backend and admin-panel first. Start the panel with npm run start -- --port 3403. Run npm run test:integration in admin-panel. The test needs Chrome and downloads a disposable MongoDB binary through the backend's existing memory-server dependency. It uses synthetic records and forwards the panel's API requests to an isolated Nest server. ADMIN_UI_URL can override the test panel URL.

The test covers login, existing navigation, profile approval, campaign approval/pause/resume, member suspension/restoration/session revocation, deletion, activity history, cookie restoration, regular-admin navigation and widths 320, 390, 768 and 1280. Test screenshots are written to the operating system temporary folder. No production credentials or data are used.
