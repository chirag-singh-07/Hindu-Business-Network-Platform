import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/session.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/profile/city_groups_page.dart';

class _Memory extends Vault {
  String? token;
  @override
  Future<String?> read(String key) async => token;
  @override
  Future<void> save(String key, String? value) async => token = value;
}

class _GroupsApi extends Api {
  static const groupId = '650000000000000000000003';
  static const eventId = '650000000000000000000004';
  bool joined = false, registered = false, eventCancelled = false;
  final actions = <String>[];
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async {
    if (path == 'auth/login') {
      return {'accessToken': 'access', 'refreshToken': 'refresh'};
    }
    if (path.startsWith('city-groups/public/$groupId/events')) {
      return {
        'items': <Json>[
          {
            'id': eventId,
            'title': 'City networking evening',
            'description':
                'Meet other local HBN members and explore business opportunities.',
            'venue': 'Community hall',
            'startsAt': '2099-01-01T18:00:00.000Z',
            'capacity': 20,
            'rsvpCount': registered ? 1 : 0,
          },
        ],
        'nextCursor': null,
      };
    }
    if (path.startsWith('city-groups/public?')) {
      return {
        'items': <Json>[
          {
            'id': groupId,
            'title': 'Jaipur business circle',
            'city': 'Jaipur',
            'state': 'Rajasthan',
            'description': 'An open city group for HBN business members.',
          },
        ],
        'nextCursor': null,
      };
    }
    if (path == 'city-groups/me') {
      return {
        'items': joined
            ? <Json>[
                {
                  'group': {'id': groupId},
                },
              ]
            : <Json>[],
        'nextCursor': null,
      };
    }
    if (path == 'city-groups/me/rsvps') {
      return {
        'items': registered
            ? <Json>[
                {
                  'eventId': eventId,
                  'status': 'going',
                  'event': {
                    'title': 'City networking evening',
                    'status': eventCancelled ? 'cancelled' : 'published',
                  },
                },
              ]
            : <Json>[],
        'nextCursor': null,
      };
    }
    if (path == 'city-groups/$groupId/join' && body != null) {
      joined = true;
      actions.add('join');
      return {'joined': true};
    }
    if (path == 'city-groups/events/$eventId/rsvp' && body != null) {
      registered = true;
      actions.add('rsvp');
      return {'status': 'going'};
    }
    return {};
  }

  @override
  Future<Json> mutate(
    String path, {
    required String method,
    Json? body,
    String? bearer,
  }) async {
    if (path == 'city-groups/$groupId/join' && method == 'DELETE') {
      joined = false;
      actions.add('leave');
    }
    if (path == 'city-groups/events/$eventId/rsvp' && method == 'DELETE') {
      registered = false;
      actions.add('cancel');
    }
    return {};
  }
}

void main() {
  test('Event invitations use the public landing URL', () {
    expect(
      publicCityEventUrl(_GroupsApi.eventId).toString(),
      'https://hindubusinessnetwork.in/events/${_GroupsApi.eventId}',
    );
  });
  testWidgets('Member joins a city group and registers for its event', (
    tester,
  ) async {
    final api = _GroupsApi();
    final session = Session(api, _Memory());
    await session.login('login', {});
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: CityGroupsPage(session)),
    );
    await tester.pumpAndSettle();
    expect(find.text('Jaipur business circle'), findsOneWidget);
    await tester.ensureVisible(find.text('Join group'));
    await tester.tap(find.text('Join group'));
    await tester.pumpAndSettle();
    expect(api.actions, contains('join'));
    await tester.tap(find.text('View events'));
    await tester.pumpAndSettle();
    expect(find.text('City networking evening'), findsOneWidget);
    expect(find.text('Invite via WhatsApp'), findsOneWidget);
    await tester.tap(find.text('Register for event'));
    await tester.pumpAndSettle();
    expect(api.actions, contains('rsvp'));
    expect(find.text('Cancel registration'), findsOneWidget);
  });
  testWidgets('Cancelled event remains visible to its registrant', (
    tester,
  ) async {
    final api = _GroupsApi()
      ..registered = true
      ..eventCancelled = true;
    final session = Session(api, _Memory());
    await session.login('login', {});
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: CityGroupsPage(session)),
    );
    await tester.pumpAndSettle();
    expect(find.text('My event registrations'), findsOneWidget);
    expect(find.text('Event cancelled'), findsOneWidget);
  });
}
