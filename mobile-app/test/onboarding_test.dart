import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/market_art.dart';
import 'package:members/auth/onboarding.dart';

void main() {
  Future<void> show(
    WidgetTester tester, {
    Size size = const Size(390, 844),
    bool dark = false,
    bool busy = false,
    double scale = 1,
    String error = '',
    bool reduced = false,
  }) async {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(tester.view.reset);
    var index = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) {
            return MediaQuery(
              data: MediaQuery.of(context).copyWith(
                textScaler: TextScaler.linear(scale),
                platformBrightness: dark ? Brightness.dark : Brightness.light,
                disableAnimations: reduced,
              ),
              child: StatefulBuilder(
                builder: (context, update) => Onboarding(
                  slide: index,
                  busy: busy,
                  error: error,
                  onSlide: (i) => update(() => index = i),
                  onSignIn: () {},
                  onRegister: () {},
                ),
              ),
            );
          },
        ),
      ),
    );
    await tester.pump();
  }

  for (final size in [
    const Size(320, 568),
    const Size(740, 360),
    const Size(1024, 1366),
  ]) {
    testWidgets('Actions remain reachable at 200% text on $size', (
      tester,
    ) async {
      await show(tester, size: size, scale: 2, dark: true);
      final action = find.byType(FilledButton);
      final theme = Theme.of(tester.element(action));
      expect(theme.colorScheme.brightness, Brightness.dark);
      expect(theme.colorScheme.primary, const Color(0xffffab77));
      expect(tester.getSize(action).height, greaterThanOrEqualTo(56));
      await tester.ensureVisible(action);
      await tester.pumpAndSettle();
      expect(action.hitTestable(), findsOneWidget);
      final signIn = find.text('Already a member? Sign in');
      await tester.ensureVisible(signIn);
      await tester.pumpAndSettle();
      expect(signIn.hitTestable(), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets('Swipe updates accessible progress without motion', (
    tester,
  ) async {
    await show(tester, reduced: true);
    expect(find.bySemanticsLabel('Introduction, page 1 of 3'), findsOneWidget);
    expect(
      Theme.of(tester.element(find.byType(FilledButton))).colorScheme.primary,
      const Color(0xffc44609),
    );
    await tester.fling(find.byType(MarketArt), const Offset(-200, 0), 800);
    await tester.pump();
    expect(find.bySemanticsLabel('Introduction, page 2 of 3'), findsOneWidget);
    expect(find.byType(MarketArt), findsOneWidget);
    await tester.fling(find.byType(MarketArt), const Offset(200, 0), 800);
    await tester.pumpAndSettle();
    expect(find.text('Explore HBN'), findsOneWidget);
  });

  testWidgets('Busy blocks actions and swipe, a failed save allows retry', (
    tester,
  ) async {
    await show(tester, busy: true, reduced: true);
    expect(find.text('Please wait'), findsOneWidget);
    expect(
      tester.widget<FilledButton>(find.byType(FilledButton)).enabled,
      isFalse,
    );
    expect(
      tester
          .widgetList<TextButton>(find.byType(TextButton))
          .every((b) => !b.enabled),
      isTrue,
    );
    await tester.fling(find.byType(MarketArt), const Offset(-200, 0), 800);
    await tester.pumpAndSettle();
    expect(find.text('01 / 03'), findsOneWidget);
    await show(tester, error: 'Unlock your phone and retry.');
    expect(find.text('Unlock your phone and retry.'), findsOneWidget);
    expect(
      tester.widget<FilledButton>(find.byType(FilledButton)).enabled,
      isTrue,
    );
  });
}
