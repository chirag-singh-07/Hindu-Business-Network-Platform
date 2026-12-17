# HBN Members

Android and iOS Flutter preview for Hindu Business Network. The application ID is `in.hindubusinessnetwork.members`. The home feed, member search, posts, photos, likes and comments use live member data. Posting, commenting and reacting change real records. Bookmarks last for this session. My posts filters the loaded pages. Use Load more to search older pages. Authentication uses the production API at https://api.hindubusinessnetwork.in/api/v1. Registration, email verification, password reset and sign-out affect real accounts. Open Account to see the signed-in email or sign out.

## Onboarding and registration

Swipe the welcome illustration or tap Explore HBN, then Next. The introduction follows system brightness, reduced motion and text size. Wider landscape layouts place the controls beside the artwork. Use the question mark on sign-in to replay the introduction. Registration collects name and email, phone and postal details, street and region, then password, confirmation and consent. Previous step preserves entries until you leave registration. The app submits once after the final step and then requests the email code. To resume verification, open Create account and choose I have a verification code below the email field. Use Forgot password? for a reset code or to enter a code you already have.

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

- lib/main.dart owns member navigation and the account action sheet. Tap the profile icon to view account details or sign out. The plus button opens the post composer, which defaults to members only.
- lib/core/theme/app_theme.dart defines HbnTheme and HbnPrimaryButton. All screens follow system brightness. Button press feedback, tab animations and reaction transitions respect reduced motion. lib/core/member_widgets.dart provides grouped surfaces and shared list states. Cupertino icons are bundled with the app. lib/auth/auth_layout.dart provides the shared keyboard-aware layout, brand, progress and session states. lib/auth/gate.dart handles the existing account flow, including OTP autofill and the resend timer.
- lib/network.dart manages paginated feed state. Pull down to refresh or scroll for the next ten posts. The home tab checks every 30 minutes when visible at the top.
- lib/feed and lib/directory contain the feature views. The composer defaults to members only. One optional still JPEG, PNG or WebP up to 5 MiB and 25 megapixels can accompany a required caption. For a device check use an approved test account and verify the new post, photo, reaction and comment after refreshing on the member website.
- assets/hbn.jpg supplies the header and launcher artwork. Run `dart run flutter_launcher_icons` after changing it.

- lib/auth/gate.dart manages onboarding, account forms, loading and retry. lib/auth/session.dart uses the mobile token contract in ../backend/CLIENTS.md. The refresh token and onboarding flag use flutter_secure_storage. Access tokens stay in memory. Cold starts rotate the refresh token, and the account and membership endpoints are checked on startup and resume. A rejected session requires a new login. An offline sign-out clears local access but cannot guarantee server revocation.

Use a dedicated test account for device checks. Sign in, force-stop the app, reopen and confirm the email in Account. Repeat offline and retry after reconnecting. Sign out, relaunch and confirm the login screen. Automated tests use in-memory storage and a simulated API.
