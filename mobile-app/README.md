# HBN Members

Android and iOS Flutter preview for Hindu Business Network. The application ID is `in.hindubusinessnetwork.members`. The home feed, member directory, text composer, comments, likes, saved posts and local profile use sample content. Closing the process clears edits. Authentication uses the production API at https://api.hindubusinessnetwork.in/api/v1. Registration, email verification, password reset and sign-out affect real accounts. Open Account to see the signed-in email or sign out.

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

- lib/main.dart owns Material theme and navigation.
- lib/network.dart holds the local sample model and ChangeNotifier.
- lib/feed and lib/directory contain the feature views.
- assets/hbn.jpg supplies the header and launcher artwork. Run `dart run flutter_launcher_icons` after changing it.

- lib/auth/gate.dart manages onboarding, account forms, loading and retry. lib/auth/session.dart uses the mobile token contract in ../backend/CLIENTS.md. The refresh token and onboarding flag use flutter_secure_storage. Access tokens stay in memory. Cold starts rotate the refresh token, and the account and membership endpoints are checked on startup and resume. A rejected session requires a new login. An offline sign-out clears local access but cannot guarantee server revocation.

Use a dedicated test account for device checks. Sign in, force-stop the app, reopen and confirm the email in Account. Repeat offline and retry after reconnecting. Sign out, relaunch and confirm the login screen. Automated tests use in-memory storage and a simulated API.
