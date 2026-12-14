# Phase 11 — Flutter Mobile App Integration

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
Next verify installed app session persistence and connect member data. Keep sample data isolated from signed-in accounts. See `../mobile-app/MOBILE_APP_PRD.md` and `../development/RECOMMENDED_AI_SKILLS.md`.
