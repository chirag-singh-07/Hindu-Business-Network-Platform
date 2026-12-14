import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/main.dart';

void main() {
  testWidgets('Search and inspect a member on a small phone', (t) async {
    t.view.physicalSize = const Size(320, 568);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(
      MaterialApp(
        home: Home(email: 'sample@example.com', logout: () {}),
      ),
    );
    await t.tap(find.text('Find'));
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextField), 'no matches');
    await t.pumpAndSettle();
    expect(find.textContaining('No matches'), findsOneWidget);
    await t.enterText(find.byType(TextField), 'Kochi');
    await t.pumpAndSettle();
    await t.tap(find.text('Malabar Roasters'));
    await t.pumpAndSettle();
    expect(find.textContaining('Coffee'), findsOneWidget);
  });
  testWidgets('Saved and liked states follow the same post', (t) async {
    await t.pumpWidget(
      MaterialApp(
        home: Home(email: 'sample@example.com', logout: () {}),
      ),
    );
    await t.tap(find.byTooltip('Like').first);
    await t.pump();
    await t.tap(find.byTooltip('Bookmark').first);
    await t.pump();
    await t.tap(find.text('Saved'));
    await t.pumpAndSettle();
    expect(find.byTooltip('Unlike'), findsOneWidget);
    await t.tap(find.byTooltip('Remove bookmark'));
    await t.pumpAndSettle();
    expect(find.textContaining('Bookmark a post'), findsOneWidget);
  });
  testWidgets('Compose, comment and view profile', (t) async {
    await t.pumpWidget(
      MaterialApp(
        home: Home(email: 'sample@example.com', logout: () {}),
      ),
    );
    await t.tap(find.byTooltip('New post'));
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextField), '   ');
    await t.pump();
    expect(t.widget<FilledButton>(find.byType(FilledButton)).onPressed, isNull);
    await t.enterText(find.byType(TextField), 'First update');
    await t.pump();
    await t.tap(find.text('Post'));
    await t.pumpAndSettle();
    await t.tap(find.byTooltip('Add comment').first);
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextField), 'Thanks');
    await t.pump();
    await t.tap(find.text('Reply'));
    await t.pumpAndSettle();
    await t.tap(find.text('Profile'));
    await t.pumpAndSettle();
    expect(find.text('First update'), findsOneWidget);
    expect(find.textContaining('Thanks'), findsOneWidget);
  });
}
