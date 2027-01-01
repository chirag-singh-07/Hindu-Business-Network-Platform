# HBN Members

When the backend enables checkout, a signed-in Free member may see a Premium plans prompt one minute after entering Home. It opens Billing and can be hidden for the current local day on this device and member account. The offer never starts a payment directly.


The session-opening screen shows the HBN logo immediately with a small animated
halo and the message “Opening your HBN space…”. It leaves as soon as the
existing account checks finish; there is no minimum animation delay. Reduced
motion keeps the halo still, and a failed check offers Retry and Sign out.


## Visual system and notifications

The app follows the system light/dark appearance with an animated theme change.
Shared blue and navy colors, type roles, spacing, rounded surfaces and a
translucent navigation bar give the member screens a consistent visual rhythm.
Account screens animate their ambient background when the system theme changes.
The notification inbox distinguishes unread updates, offers All/Unread views,
shows relative times and includes a sample alert appearance preview. This
preview is UI only; it does not send a device push. The existing notification
API and preferences continue to drive the inbox.


## Dashboard

The bottom tabs are Dashboard, Feed, New post, Chats and Profile. Dashboard
loads your lead, networking, learning, registered event, notification, referral
and membership summaries from the existing signed-in API. The charts label the
counts they compare; unavailable responses show unavailable values, while
shortcuts remain usable. Pull down to refresh. Find members and Settings are
available from dashboard shortcuts. The Settings gear is in the dashboard
header, not the profile header; Chats remains a bottom tab.

`preview/dashboard-overview.png` and `preview/dashboard-actions.png` show
fictional sample figures for UI review. The optional
`lib/dashboard/preview.dart` entry point blocks live API calls and marks its
sample data visibly. Normal app launch always uses the signed-in backend.

Notifications includes event reminders, event cancellation and learning review notices that
open the related screens. Event cards can share a public registration link
through WhatsApp, with a copied-link fallback.

Settings includes Learning & credits. Members can submit completed course
attendance and track pending, approved or rejected reviews. Only approved
hours count; these are internal HBN credits, not external certification.

Settings includes City groups & events. Members can discover open groups,
join or leave, view upcoming events, and register or cancel using their
verified account. Public event links are available on the landing website.

Settings includes Networking activity for one-to-one meetings and
closed-business proposals. The other member must confirm before an item
counts. Deal amounts are private to the two members and staff, are entered
before tax, and can be reversed with a reason. This does not trigger payment
or signup referral credit.

Business leads are available from Settings. Members can send an opportunity to an accepted connection and follow recipient-controlled progress. This is separate from the invite-link and paid registration reward flow. Do not enter third-party contact details in a lead; share them only after consent.

## Member networking

Find members by name, or apply city and state filters when your plan includes
advanced directory search. A member result can send a connection request;
Settings > Connections lists incoming, sent and accepted relationships with
accept, decline, withdraw and remove actions. The backend controls transitions
and visibility. Member profiles link to ratings and reviews; only accepted
connections can publish a review. Settings > Notifications shows the paged
in-app activity inbox and server-backed preferences. External push delivery
is not configured. Public business profiles show a QR code, copy link and
WhatsApp share button. Private or member-only businesses have no public link.

The mobile interface uses a blue and white theme in light mode and a deep
navy and blue theme in dark mode. The supplied HBN logo artwork is unchanged;
its framed entrance animates on screen. Session checks show three animated
blue dots without delaying authentication. Reduced-motion settings make the
logo and loading indicator static. Onboarding illustrations use the same blue
palette. This is a UI-only change; login, session restoration and API behavior
remain the same.

Business requirements are available under Settings: browse public approved listings, post a text requirement for staff review, privately respond to another member, see replies to your own listings, close a listing and share a public link. Membership opens native Razorpay checkout only when the backend catalog says it is available. The backend creates the order, verifies the checkout signature and confirms captured status. Payment history can be checked or resumed. Direct referral credits appear in Invite businesses; they apply automatically to a later paid renewal after the original refund window. Gateway test and live device payment acceptance remain required before enabling production checkout.

Android and iOS Flutter preview for Hindu Business Network. The application ID is `in.hindubusinessnetwork.members`. The home feed, member search, posts, photos, likes and comments use live member data. Posting, commenting and reacting change real records. Bookmarks last for this session. My posts filters the loaded pages. Use Load more to search older pages. Authentication uses the production API at https://api.hindubusinessnetwork.in/api/v1. Registration, email verification, password reset and sign-out affect real accounts. Tap the gear for Settings, including Saved, My posts, the signed-in email and Sign out.

## Onboarding and registration

Swipe the welcome illustration or tap Explore HBN, then Next. The introduction follows system brightness, reduced motion and text size. Wider landscape layouts place the controls beside the artwork. Use the question mark on sign-in to replay the introduction. Registration collects name and email, phone and postal details, street and region, then password, confirmation and consent. Previous step preserves entries until you leave registration. The app submits once after the final step and then requests the email code. Email verification takes one six-digit code. The previous screen supplies the email. Use Change email to correct it. To resume verification, enter the original address in Create account and choose I have a verification code. For password recovery, enter your address in Forgot password? and request a code or choose I have a reset code.

## My profile

Open Profile, then create or edit your profile. Use About for business details and visibility. Your saved business picture is loaded through the protected backend and appears on your profile, the profile tab, member search and post author rows. A member whose business picture is unavailable shows the framed fallback icon. Tap your framed picture to choose or remove a device-local thumbnail. It is stored in secure storage by account, persists across sign-out and is never uploaded; it overrides the business picture only on your device. Pull down to reload both the profile and business picture. Saving writes to the live account. The visibility switches control member access. A private personal profile hides the business too. Location and business contact sharing start off. A visible business lists its city, state and country regardless of contact sharing.

New businesses require a still JPEG, PNG or WebP logo up to 5 MiB and 25 megapixels. The API accepts a logo on creation only. Staff control verification. Account email and personal registration phone and street address are outside these editors.

Posts uses the member feed and filters by author. The profile reads up to three pages of 50 items per collection per batch. A plus after a count means more pages remain. Use Load more to finish counts or Load older posts. Followers and Following use your private lists. Find members and these lists open read-only profiles with the information the server shares. Other members’ follow lists and totals are unavailable.

## Settings

The gear opens activity shortcuts, Followers, Following, Notifications, Membership and account management. Delete account prepares a request. Choose a reason or Prefer not to say, acknowledge permanence and review the draft. Copy it or open your email app, address it to a verified HBN support contact and send it from the registered address. There is no configured recipient or automatic submission. Only a super admin can delete accounts. Sign out is at the bottom of Settings.

## Chats

Use Chats to view conversations, filter unread chats and search names and recent message previews in loaded results. Use the compose icon to select an accepted connection. HBN checks Premium messaging access on the server. The app sends real text messages of up to 2,000 characters. A retry with the same draft reuses the message ID. Opening a conversation marks visible incoming messages as read. Viewing inbox previews leaves receipts unchanged.

Pull down to refresh the inbox. The first page also refreshes every 30 seconds while visible without a search. Threads check for new messages every 12 seconds while visible near the latest messages. Use the refresh icon for an immediate check. Older pages load on demand. Push notifications, presence and typing indicators are outside this implementation.

## Required AI coding skills

Follow the mobile rules in the repository AGENTS.md. With Node.js, Python 3 and Codex CLI available, install the following once per development environment. Run the initializer in a clean directory and keep only .agents/skills/ui-ux-pro-max in the project skills directory or copy that folder to ~/.codex/skills/ui-ux-pro-max. Restart Codex and confirm both skills are discoverable before mobile work.

```sh
npm install -g ui-ux-pro-max-cli
uipro init --ai codex
codex plugin marketplace add flutter/agent-plugins
codex plugin add dart-flutter@dart-flutter
```

## Run locally

Use Flutter stable (tested SDK 3.38.5, Dart 3.10.4). Open this directory in Android Studio or VS Code. Install the Android SDK and an emulator using Android Studio, review any outstanding licenses with `flutter doctor --android-licenses` and run the following commands.

```sh
flutter doctor
flutter pub get
flutter emulators
flutter emulators --launch Small_Phone
flutter devices
flutter run
```

Replace Small_Phone with your emulator ID or connect a phone with USB debugging enabled. On macOS install Xcode, its command line tools and an iOS simulator. Start Simulator and use `flutter run`. For physical iPhones configure a developer team in ios/Runner.xcworkspace.

## Checks

Run `flutter analyze`, `flutter test` and `flutter build apk --debug`. The APK is in build/app/outputs/flutter-apk. Use `flutter build ios --simulator` on macOS. Set up distribution signing before publishing.

## Structure

- lib/main.dart hosts Dashboard, Feed, New post, Chats and Profile. Member search opens from Dashboard or Settings. lib/dashboard contains the live summary and a sample-only preview entry point. lib/settings.dart provides shortcuts and activity screens. lib/profile contains the member and business forms, local avatar, member lists, account summaries and deletion request form. Settings handles sign-out confirmation. The plus button opens the post composer, which defaults to members only.
- lib/core/theme/app_theme.dart defines HbnTheme and HbnPrimaryButton. All screens follow system brightness. Button press feedback, tab animations and reaction transitions respect reduced motion. lib/core/member_widgets.dart provides grouped surfaces and shared list states. Cupertino icons are bundled with the app. lib/auth/auth_layout.dart provides the shared keyboard-aware layout, brand, progress and session states. lib/auth/gate.dart handles the existing account flow, including OTP autofill and the resend timer.
- lib/network.dart manages paginated feed state. Pull down to refresh or scroll for the next ten posts. The Feed tab checks every 30 minutes when visible at the top.
- lib/feed and lib/directory contain the feature views. The composer defaults to members only. One optional still JPEG, PNG or WebP up to 5 MiB and 25 megapixels can accompany a required caption. For a device check use an approved test account and verify the new post, photo, reaction and comment after refreshing on the member website.
- assets/hbn.jpg supplies the header and launcher artwork. Run `dart run flutter_launcher_icons` after changing it.

- lib/auth/gate.dart manages onboarding, account forms, loading and retry. lib/auth/session.dart uses the mobile token contract in ../backend/CLIENTS.md. The refresh token and onboarding flag use flutter_secure_storage. Access tokens stay in memory. Cold starts rotate the refresh token, and the account and membership endpoints are checked on startup and resume. A rejected session requires a new login. An offline sign-out clears local access but cannot guarantee server revocation.

Use a dedicated test account for device checks. Sign in, force-stop the app, reopen and confirm the email in Settings. Repeat offline and retry after reconnecting. Sign out, relaunch and confirm the login screen. Automated tests use in-memory storage and a simulated API.
