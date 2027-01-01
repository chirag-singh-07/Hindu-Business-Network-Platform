# Phase 11 — Flutter Mobile App Integration

## 2026-12-30 membership purchase screens

The Billing screen now shows Free, monthly and annual plans; active Premium
status; the exact prepared Razorpay order including tax and renewal credit;
confirmed, pending and failed result states; history; sync; and refund requests.
Dashboard and Settings lead directly to it. Own and peer profiles show the
server-derived paid badge separately from business review. Checkout remains
disabled by the backend until the deferred webhook and payment tests pass.
Flutter analysis, all 78 tests, and the Android debug build passed.
Physical device payment acceptance remains open.


## 2026-12-29 session-loading polish

- [x] Show the existing HBN logo immediately with an isolated, inexpensive animated halo.
- [x] Replace technical session-check copy with “Opening your HBN space…” and preserve retry/sign-out on failure.
- [x] Respect reduced motion and compact/large-text layouts without adding a minimum loading delay.
- [ ] Review the loader in light and dark mode on a physical phone when unlocked.

Flutter analysis passed with no issues, all 75 Flutter tests passed, and
`flutter build apk --debug` produced an APK. The phone was not connected during
this check, so the updated loader was not installed or visually reviewed on a
physical device. Session/API contracts are unchanged.


## 2026-12-29 approved visual system and notification UI

- [x] Audit the current mobile UI, then obtain approval for the recommendations and blue/glass design system.
- [x] Refine shared light/dark theme, type roles, spacing, card surfaces and restrained glass navigation.
- [x] Animate the auth layout background with system theme changes.
- [x] Redesign the in-app notification inbox and add an alert-style UI preview without changing delivery logic.
- [ ] Save and review the generated original HBN notification cue, then bundle it for app alert use. The local audio save tool failed; no asset is in the app.
- [ ] Check light/dark screens and system theme transitions on the connected phone.

Shared-theme Flutter analysis, all 73 tests and Android debug build passed.
Notification UI Flutter analysis and all 74 tests passed; the final Android
debug APK built and installed on the connected phone without clearing app data.
The final auth layout also passed analysis, 16 focused tests and a debug APK
build; it was reinstalled without clearing app data. The phone was locked, so
visual review is pending. No backend or external push work was done.

## 2026-12-28 member dashboard and navigation

- [x] Dashboard reads existing signed-in lead, networking, learning, event, notification, referral and membership summaries.
- [x] Show labeled charts, upcoming registered events and shortcuts to every existing member action.
- [x] Keep Feed, New post, Chats and Profile in the bottom bar; move member search to dashboard shortcuts and remove Settings from the profile header.
- [x] Include loading, partial failure and empty states; provide clearly marked fictional preview renders.
- [ ] Verify the signed-in dashboard and navigation on a physical phone and against live API data.

`flutter analyze` passed without issues, all 73 Flutter tests passed, and
`flutter build apk --debug` produced an APK. After the final direct-navigation
adjustment, 12 focused dashboard/navigation tests also passed. No
backend/API/data-model change or live release was made.

## 2026-12-28 BNI-inspired member networking phase 1

- [x] Send and manage connection requests from member search and a dedicated screen.
- [x] Show paged in-app notifications and save server preferences.
- [x] Read, write and remove eligible connected-member reviews.
- [x] Search members by city/state under existing server Premium entitlement.
- [x] Share a public business listing by QR, copied URL or WhatsApp. The backend omits its share ID for nonpublic businesses.
- [ ] Verify signed-in flows on a physical phone and cross-client web screens.
- [ ] Complete business-lead referrals, one-to-ones, TYFCB and networking stats.
- [ ] Decide local group model before chapter-like visitor and event work.

Backend typecheck/lint/build and 54 tests passed. Flutter analysis, 63 tests and Android debug APK build passed. No live VPS deployment or iOS build was performed.

## 2026-12-28 blue mobile theme and loading animation

Approved the UI audit recommendations and the blue/white design system before editing. Replaced the app-wide warm light/dark theme colors, retinted the three onboarding scenes, and reused a framed logo entrance across the header, onboarding and authentication screens. Session checks use three animated dots with a static reduced-motion mode. The original logo image, API contracts, session logic and data models are unchanged. Flutter analysis passed, all 58 tests passed, and `flutter build apk --debug` passed. Physical-phone and iOS visual acceptance remain open.

## 2026-12-21 protected business pictures and search

The mobile profile previously showed only a photo picked into device storage, so the backend business picture never appeared. It now loads the owner's picture from `/members/me/business-logo` and a visible peer's picture from `/members/:userId/business-logo` through the authenticated session. Feed posts, the profile tab and search rows use the same picture widget; missing/private images show the existing fallback icon. A local owner photo still overrides the shared business picture on that device. Cache is bounded to 32 author pictures for five minutes and invalidated on business edit or profile refresh. Search uses a lazy list, clearer result hierarchy, accessible search/clear controls and loading/empty/error feedback. Dart analysis passed, all 56 tests passed including protected picture, feed author, fallback, override and search interactions, and `flutter build apk --debug` passed. No phone or iOS visual acceptance was performed.


## 2026-12-20 business exchange and native checkout

Added browse/post/respond/close/share and private response views for business requirements in Settings. Membership billing now uses the official Razorpay Flutter SDK when the backend enables checkout, with server order creation, signed callback confirmation, status/history, resume and refund request. Direct referral credit totals appear on the invite screen. Flutter analysis, all 51 tests and the final Android debug build passed. No real provider payment or signed-in device flow was verified.

## 2026-12-19 referrals, privacy and membership

Added the member's direct referral dashboard with copy and WhatsApp sharing, skeleton and retry states. The business editor now preserves public listing and independent public contact visibility. Membership reads the shared commerce catalog for monthly and annual totals. Referral rewards and mobile in-app checkout remain unavailable. Dart analysis and all 51 tests passed after the membership display change. Android debug build passed before that final display change; rebuild it before a device release.

## 2026-12-17 - Shared API

The shared backend supports saved and authored feeds, counts, deletion requests, live chat commands and device registration. Flutter controls and device validation remain separate. See [client contracts](../../backend/CLIENTS.md#member-backend-update-2026-12-17).

## 2026-12-17 - Mobile profiles and account settings

Added Posts and About, a device-only photo picker, follower lists, skeleton states, animated tabs, Settings navigation and bottom sign-out. Delete account prepares an email draft or clipboard text. Members must supply the verified recipient and send it themselves. No member deletion endpoint or configured support address exists. Dart analysis, 47 tests and 6 simulated UI previews passed. Android debug build 11 was signed, installed and cold launched on the connected Vivo. The session restored to Home and the new Profile tab showed setup, counts and Posts and About controls. No account data or messages changed. Physical photo selection, live deletion request handoff and native iOS remain unverified.

## 2026-12-17 - Mobile messaging and navigation

The profile now lives in a tab with sign-out confirmation. The gear opens Settings and links to existing activity screens. Messaging uses the live session and the server decides access. Dart analysis and 40 tests passed. Android build 10 was signature-verified, installed and launched on Vivo. On the signed-in build 9, both live profile reads returned empty and required-field checks worked. No member data was saved. Profile edits and message sends were tested using mocks. Native iOS verification remains open.

## 2026-12-17 - Flutter profiles and email verification

Flutter uses the production member endpoints through the existing authenticated session. Profile forms validate before sending changed fields. New business setup requires a logo. Editing a business cannot replace it. Verification takes a six-digit code and reuses the supplied address. Dart analysis, 33 tests, four simulated previews and the Android debug build passed. Build 9 launched on the connected Vivo at sign-in. Both production profile GETs rejected anonymous access with 401. Profile saves were tested with mock HTTP only. Authenticated device reads and native iOS checks remain pending.

## 2026-12-17 - Mobile navigation and interaction design

The app-wide UI update retains HBN colors, onboarding artwork, existing auth and feed requests, ten-post pagination and 30-minute refresh. Widget checks cover reduced motion, large text, the account sheet, audience changes, member search and keyboard handling. Local previews use simulated data. Native iOS validation requires macOS and remains pending.

Flutter analysis was clean and all 26 tests passed with simulated accounts. Verified the debug APK signature, updated the connected Vivo to build 8 without clearing storage, and confirmed that Android displayed the app in the foreground. Live writes and iOS were not tested.

## 2026-12-14 - Mobile authentication screens

Completed the grouped auth UI as authorized. Registration retains three controls per step, including consent on the final step. Signup still opens verification. Tested the existing-code shortcut, paste and resend cooldown, offline session retry, and enlarged text in dark portrait and landscape layouts. Reviewed ten local Flutter screen renders. A physical device check remains pending.

Static analysis and all 22 Flutter tests passed. The signed Android debug APK (version code 7) was verified. Tests used simulated accounts. No live OTP was requested.

## 2026-12-14 - Mobile sign-in

Onboarding and sign-in use HbnTheme. Reviewed local Flutter renders for light, dark, compact and validation states. New widget coverage includes large text, keyboard insets, invalid input, offline failure, password visibility and navigation. On a signed-out phone use View introduction on sign-in to replay onboarding. Do not clear data or sign out an active session. Wait for review before the next screen.

Static analysis and all 18 Flutter tests passed. The Android debug APK built with version code 6. Windows and ADB did not detect a phone for installation.

## 2026-12-14 - Shared mobile theme and onboarding

Phase 4 UI work began after the audit and design approvals. Only onboarding uses the shared theme. Reviewed local Flutter renders of every slide plus compact, dark and landscape variants. Tests cover 200% text, screen reader progress, reduced motion, busy and retry states. Keep session data intact for the USB preview. Await approval before the next screen.

Static analysis passed and all 16 Flutter tests passed. The Android debug APK built successfully (version code 5) and its signature verified. The USB phone was unavailable during the checks.

## 2026-12-14 - Mobile UI skill setup

Added mandatory mobile skill guidance to AGENTS.md. Verified UI UX Pro Max Flutter search support and enabled the Dart/Flutter plugin 1.0.8 locally. Restart Codex before the read-only audit. No app source changed. Flutter build and tests deferred until an approved screen edit.


## 2026-12-14 - Flutter onboarding and authentication design

Added three illustrated onboarding scenes, replay from sign-in, refreshed authentication screens and a four-step registration form. Each step has three controls including final consent. Validation runs per step and back navigation keeps the draft in memory. The mobile API is unchanged. Widget checks passed at 320 x 568 for registration, including validation, back navigation, consent and OTP.


## 2026-12-14 - Flutter live feed

Mobile feed and directory now use member bearer requests with coordinated refresh. Home loads ten posts at a time. Composer defaults to members only and supports one captioned gallery photo. Reactions, visible liker lists and comments use the production contract. Bookmarks are session-only and My posts filters loaded pages. Flutter analysis, 11 tests, Android debug build, 10 backend social tests and isolated MongoDB integration passed including WebP, audience, counts and cursor checks. Production public feed returned an empty page and the unauthenticated member route returned 401. No production writes. Next verify picker and signed-in cross-client activity on a device. iOS build requires macOS.


## 2026-12-14 - Flutter member authentication

Onboarding, secure session checks, sign-in, registration, email verification and resend, password recovery and sign-out use the production mobile contract. The social feed remains a local preview. Flutter analysis and eight tests passed, including simulated cold start, concurrent refresh, expiry, offline recovery and form flows. Android debug build passed. Live health and unauthenticated auth/me checks returned 200 and 401. No live user credentials or OTP were used. Next verify sign-in, force-stop, relaunch and sign-out with a dedicated account on Android and iOS. iOS build requires macOS.


## 2026-12-14 backend progress
Member token pair rotation and the shared HTTP and WebSocket contracts are available. Flutter device integration remains pending. See [client contract](../../backend/CLIENTS.md).
**Status:** Flutter preview in progress. **Depends on:** backend API/authentication, membership authorization and core domain contracts.

## 2026-12-14 - Mobile preview

Flutter 3.38.5 and Dart 3.10.4. Static analysis, three widget tests (also repeated in the root folder) and the Android debug APK build passed. Gradle uses 8.14.3. Flutter doctor reported outstanding Android licenses. No device run or iOS build on this Windows host. The preview uses in-memory samples. The authentication update above supersedes this preview.

## Objective
Deliver the member iOS/Android app in Flutter/Dart, sharing identity, permissions, profile, connections, membership, messages and ads with the website.

## Scope
- [x] Initialize Flutter stable app and commit `pubspec.lock`.
- [ ] Use feature-first views, view models, repositories and services.
- [ ] Select routing, state, API, secure storage, push and deep-link packages; record an ADR.
- [ ] Consume REST/OpenAPI and authenticated WebSockets; never connect directly to MongoDB.
- [ ] Implement onboarding/auth, profile, feed, directory, connections, membership, chat, reputation, ads, notifications and privacy settings.
- [ ] Add offline/error/retry/loading states, accessibility, scalable text, safe areas and native navigation.
- [ ] Document Android SDK/emulator and iOS/macOS build tooling/CI.

## Dependencies and verification
The backend owns permissions and private field access. Client contracts follow OpenAPI. Build/analyze on supported targets; cover auth and entitlement flows with unit/widget/integration checks; review device accessibility, deep links, secure storage, push and reconnect behavior.

## Next dependency
Next verify installed app session persistence and gallery publishing with an approved test account. See `../mobile-app/MOBILE_APP_PRD.md` and `../development/RECOMMENDED_AI_SKILLS.md`.
## 2026-12-31 membership document and notices

The notification inbox labels renewal/expiry notices and opens Billing. Billing retrieves owner-scoped PDF receipt bytes through the renewable bearer session and offers the operating system share/save sheet. No payment credentials are stored on the device. Device acceptance remains pending.

Flutter analysis, the existing 78 tests, the focused three-test billing suite and Android debug APK build passed on Windows. iOS build and device share-sheet acceptance remain open.
## 2027-01-01 timed membership prompt

Home now delays an optional Premium dialog by one minute. It checks current server tier and checkout availability, avoids interrupting another route or a keyboard interaction, and saves the current local day per member when the checkbox is chosen. The CTA opens the existing Billing screen. The dialog is scrollable on compact screens and follows light/dark theme colors.

Flutter analysis and two focused widget tests passed; the Android debug APK built. iOS and physical-device popup acceptance remain open.
