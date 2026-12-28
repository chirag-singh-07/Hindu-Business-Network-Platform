// Local design preview only: run with `flutter run -t lib/dashboard/preview.dart`.
// This entry point uses fictional figures and never signs in to the API.
import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../core/theme/app_theme.dart';
import '../feed/social.dart';
import '../main.dart' show Home;

class _PreviewVault extends Vault {
  @override
  Future<String?> read(String key) async => null;
  @override
  Future<void> save(String key, String? value) async {}
}

class _PreviewApi extends Api {
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async =>
      throw const Problem('Preview only. No live account is connected.');
  @override
  Future<Json> mutate(
    String path, {
    required String method,
    Json? body,
    String? bearer,
  }) async =>
      throw const Problem('Preview only. No live account is connected.');
}

Future<Json> _sample(String path) async {
  final start = DateTime.now().add(const Duration(days: 4)).toUtc();
  return switch (path) {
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
            'startsAt': start.toIso8601String(),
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
    _ => throw StateError('Preview route unavailable: $path'),
  };
}

void main() {
  final session = Session(_PreviewApi(), _PreviewVault());
  runApp(
    RepaintBoundary(
      key: const Key('dashboard-preview-boundary'),
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: HbnTheme.light,
        home: Column(
          children: [
            Container(
              width: double.infinity,
              color: const Color(0xffdcecff),
              padding: const EdgeInsets.symmetric(vertical: 5),
              child: const Text(
                'DESIGN PREVIEW · SAMPLE DATA',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontFamily: 'Roboto',
                  color: Color(0xff123b75),
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1,
                ),
              ),
            ),
            Expanded(
              child: Home(
                api: Social(session),
                email: 'preview@example.org',
                logout: () {},
                dashboardFetch: _sample,
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
