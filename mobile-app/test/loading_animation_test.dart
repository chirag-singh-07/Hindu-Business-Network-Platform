import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/auth_layout.dart';
import 'package:members/core/theme/app_theme.dart';

void main() {
  Future<void> show(WidgetTester tester, {bool reduced = false}) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        home: Builder(
          builder: (context) => MediaQuery(
            data: MediaQuery.of(context).copyWith(disableAnimations: reduced),
            child: const Scaffold(
              body: Center(
                child: SessionStatus(
                  error: null,
                  onRetry: null,
                  onLogout: null,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  testWidgets(
    'Session halo animates while the logo stays available immediately',
    (tester) async {
      await show(tester);
      expect(find.byType(HbnBrandMark), findsOneWidget);
      expect(find.text('Opening your HBN space…'), findsOneWidget);
      final halo = tester.widget<CustomPaint>(
        find.byKey(const Key('session-halo')),
      );
      final painter = halo.painter! as HbnSessionHaloPainter;
      final before = painter.progress.value;
      await tester.pump(const Duration(milliseconds: 180));
      expect(painter.progress.value, isNot(before));
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('Reduced motion keeps the halo static', (tester) async {
    await show(tester, reduced: true);
    final halo = tester.widget<CustomPaint>(
      find.byKey(const Key('session-halo')),
    );
    final painter = halo.painter! as HbnSessionHaloPainter;
    final before = painter.progress.value;
    await tester.pump(const Duration(seconds: 2));
    expect(painter.progress.value, before);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Paused check keeps retry and sign out accessible', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 568);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(
        theme: HbnTheme.dark,
        home: Scaffold(
          body: SessionStatus(
            error: 'Please check your connection.',
            onRetry: () {},
            onLogout: () {},
          ),
        ),
      ),
    );
    expect(find.text('Connection paused'), findsOneWidget);
    expect(find.text('Retry'), findsOneWidget);
    expect(find.text('Sign out'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
