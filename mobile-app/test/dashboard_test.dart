import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/session.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/dashboard/dashboard_page.dart';

void main() {
  final eventStart = DateTime.now().add(const Duration(days: 4)).toUtc();
  Future<Json> sample(String path) async => switch (path) {
    'business-leads/stats' => {'sent': 12, 'received': 8, 'wonReported': 3},
    'networking/stats' => {
      'confirmedMeetings': 5,
      'confirmedDeals': 2,
      'confirmedAmountMinor': 125000,
    },
    'education/progress' => {'credits': 7, 'pending': 1, 'approved': 2},
    'city-groups/me/rsvps' => {
      'items': [
        {
          'status': 'going',
          'event': {
            'title': 'Jaipur business evening',
            'status': 'published',
            'startsAt': eventStart.toIso8601String(),
          },
        },
      ],
    },
    'notifications/inbox?limit=20' => {
      'items': [
        {'seen': false},
        {'seen': false},
        {'seen': true},
      ],
    },
    'referrals/me' => {'verifiedRegistrations': 4},
    'membership/me' => {'tier': 'premium'},
    _ => throw StateError('Unexpected dashboard route: $path'),
  };

  testWidgets('dashboard reads member figures and opens quick actions', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(430, 932);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final calls = <String>[];
    DashboardAction? opened;
    await tester.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        home: Scaffold(
          body: SafeArea(
            child: Banner(
              message: 'SAMPLE DATA',
              location: BannerLocation.topEnd,
              child: DashboardPage(
                session: Session(Api(), Vault()),
                fetch: (path) {
                  calls.add(path);
                  return sample(path);
                },
                onAction: (action) => opened = action,
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(calls, hasLength(7));
    expect(find.text('Premium member'), findsOneWidget);
    expect(find.text('Network activity'), findsOneWidget);
    expect(find.text('Leads received'), findsWidgets);
    expect(find.text('Learning credits'), findsOneWidget);

    await tester.scrollUntilVisible(find.text('Jaipur business evening'), 180);
    expect(find.text('Jaipur business evening'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Create post'), 180);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Create post'));
    expect(opened, DashboardAction.post);
    await tester.scrollUntilVisible(find.text('Settings'), 180);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Settings'));
    expect(opened, DashboardAction.settings);
  });

  testWidgets('dashboard keeps shortcuts when all figures fail', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        home: Scaffold(
          body: DashboardPage(
            session: Session(Api(), Vault()),
            fetch: (_) async => throw const Problem('Offline'),
            onAction: (_) {},
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Couldn’t load your dashboard'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('Create post'), 180);
    expect(find.text('Create post'), findsOneWidget);
    expect(find.text('Retry'), findsWidgets);
  });
}
