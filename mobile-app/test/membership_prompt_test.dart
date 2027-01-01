import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/session.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/profile/membership_prompt.dart';

class _MemoryVault extends Vault {
  final values = <String, String>{};
  @override
  Future<String?> read(String key) async => values[key];
  @override
  Future<void> save(String key, String? value) async {
    if (value == null) {
      values.remove(key);
    } else {
      values[key] = value;
    }
  }
}

class _MembershipApi extends Api {
  String tier = 'free';
  bool checkoutAvailable = true;
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async =>
      switch (path) {
        'auth/login' => {'accessToken': 'access', 'refreshToken': 'refresh'},
        'membership/me' => {'tier': tier},
        'commerce/catalog' => {
          'checkoutAvailable': checkoutAvailable,
          'monthlyAmountMinor': 50000,
        },
        _ => throw StateError('Unexpected route: $path'),
      };
}

void main() {
  late _MemoryVault vault;
  late _MembershipApi api;
  late Session session;
  setUp(() async {
    vault = _MemoryVault();
    api = _MembershipApi();
    session = Session(api, vault);
    await session.login('login', {});
    session.userId = 'member-1';
  });

  testWidgets('shows after a minute and respects the one-day checkbox', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    var opened = 0;
    Widget prompt(String key) => MaterialApp(
      theme: HbnTheme.light,
      home: MembershipPromptHost(
        key: ValueKey(key),
        session: session,
        clock: () => DateTime(2026, 12, 31, 10),
        onViewPlans: () async {
          opened++;
        },
        child: const Scaffold(body: Center(child: Text('Member home'))),
      ),
    );
    await tester.pumpWidget(prompt('first'));
    await tester.pump(const Duration(seconds: 59));
    expect(find.text('Ready to grow your network?'), findsNothing);
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();
    expect(find.text('Ready to grow your network?'), findsOneWidget);
    expect(find.text('₹500 / month before tax'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.ensureVisible(find.text('Don’t show again today'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Don’t show again today'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('View membership plans'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('View membership plans'));
    await tester.pumpAndSettle();
    expect(opened, 1);
    expect(vault.values['membership_prompt_day_member-1'], '2026-12-31');
    await tester.pumpWidget(prompt('second'));
    await tester.pump(const Duration(minutes: 1));
    await tester.pumpAndSettle();
    expect(find.text('Ready to grow your network?'), findsNothing);
  });

  testWidgets('does not offer checkout while payments are unavailable', (
    tester,
  ) async {
    api.checkoutAvailable = false;
    await tester.pumpWidget(
      MaterialApp(
        home: MembershipPromptHost(
          session: session,
          onViewPlans: () async {},
          child: const Scaffold(body: Text('Member home')),
        ),
      ),
    );
    await tester.pump(const Duration(minutes: 1));
    await tester.pumpAndSettle();
    expect(find.text('Ready to grow your network?'), findsNothing);
  });
}
