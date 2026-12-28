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

  testWidgets('Session loading dots animate and fit a compact screen', (
    tester,
  ) async {
    await show(tester);
    final dots = find.descendant(
      of: find.byType(HbnLoadingDots),
      matching: find.byType(Container),
    );
    expect(dots, findsNWidgets(3));
    expect(find.text('Checking your session…'), findsOneWidget);
    Color first() =>
        (tester.widget<Container>(dots.first).decoration! as BoxDecoration)
            .color!;
    final before = first();
    await tester.pump(const Duration(milliseconds: 180));
    expect(first(), isNot(before));
    expect(tester.takeException(), isNull);
  });

  testWidgets('Reduced motion keeps the loading mark static', (tester) async {
    await show(tester, reduced: true);
    final dots = find.descendant(
      of: find.byType(HbnLoadingDots),
      matching: find.byType(Container),
    );
    Color first() =>
        (tester.widget<Container>(dots.first).decoration! as BoxDecoration)
            .color!;
    final before = first();
    await tester.pump(const Duration(seconds: 2));
    expect(first(), before);
    expect(tester.takeException(), isNull);
  });
}
