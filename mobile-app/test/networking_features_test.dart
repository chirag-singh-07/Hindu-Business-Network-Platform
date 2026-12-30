import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/session.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/directory/directory.dart';
import 'package:members/feed/social.dart';
import 'package:members/network.dart';
import 'package:members/profile/connections_page.dart';
import 'package:members/profile/notifications_page.dart';
import 'package:members/profile/reviews_page.dart';
import 'package:members/profile/business_leads_page.dart';
import 'package:members/profile/networking_page.dart';

class _Memory extends Vault {
  String? token;
  @override
  Future<String?> read(String key) async => token;
  @override
  Future<void> save(String key, String? value) async => token = value;
}

class _FeatureApi extends Api {
  final calls = <String>[];
  final changes = <String>[];
  bool leadConnection = false;
  bool wonLead = false;
  bool serviceNotice = false;
  String serviceNoticeKind = 'event-cancelled';
  static const peer = '507f1f77bcf86cd799439011';
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async {
    calls.add(path);
    if (path == 'auth/login') {
      return {'accessToken': 'access', 'refreshToken': 'refresh'};
    }
    if (path.startsWith('directory?')) {
      return {
        'items': [
          {
            'userId': peer,
            'displayName': 'Demo Studio',
            'headline': 'Design',
            'connection': null,
          },
        ],
        'nextCursor': null,
      };
    }
    if (path.startsWith('connections/requests?') ||
        path.startsWith('connections?')) {
      return {
        'items': leadConnection
            ? <Json>[
                {'otherMemberId': peer},
              ]
            : <Json>[],
        'nextCursor': null,
      };
    }
    if (path == 'business-leads/received' && wonLead) {
      return {
        'items': <Json>[
          {'id': peer, 'title': 'Packaging opportunity', 'status': 'won'},
        ],
        'nextCursor': null,
      };
    }
    if (path.startsWith('business-leads/')) {
      return {'items': <Json>[], 'nextCursor': null};
    }
    if (path == 'networking/stats') {
      return {
        'confirmedMeetings': 0,
        'confirmedDeals': 0,
        'confirmedAmountMinor': 0,
      };
    }
    if (path == 'networking/meetings' && body != null) {
      changes.add('meeting:${body['peerId']}:${body['topic']}');
      return {'id': peer};
    }
    if (path.startsWith('networking/meetings')) {
      return {'items': <Json>[], 'nextCursor': null};
    }
    if (path == 'networking/deals' && body != null) {
      changes.add('deal:${body['leadId']}:${body['amountMinor']}');
      return {'id': peer};
    }
    if (path.startsWith('networking/deals')) {
      return {'items': <Json>[], 'nextCursor': null};
    }
    if (path == 'business-leads' && body != null) {
      changes.add('lead:${body['recipientId']}:${body['title']}');
      return {'id': peer};
    }
    if (path.startsWith('notifications/inbox?')) {
      return {
        'items': [
          serviceNotice
              ? {
                  'id': peer,
                  'kind': serviceNoticeKind,
                  'title': 'City networking evening',
                  'createdAt': '2026-12-28T10:00:00Z',
                  'seen': false,
                }
              : {
                  'id': peer,
                  'kind': 'message',
                  'createdAt': '2026-12-28T10:00:00Z',
                  'seen': false,
                },
        ],
        'nextCursor': null,
      };
    }
    if (path.startsWith('city-groups/public?') ||
        path == 'city-groups/me' ||
        path == 'city-groups/me/rsvps') {
      return {'items': <Json>[], 'nextCursor': null};
    }
    if (path == 'notifications/preferences') {
      return {
        'messages': true,
        'connections': true,
        'reviews': true,
        'typing': false,
        'presence': false,
      };
    }
    if (path == 'connections/requests' && body != null) {
      changes.add('request:${body['targetUserId']}');
      return {'id': peer};
    }
    if (path.startsWith('reviews/') && body != null) {
      changes.add('review:${body['rating']}');
      return {'id': peer};
    }
    if (path.startsWith('reviews/')) {
      return {
        'items': <Json>[],
        'count': 0,
        'average': null,
        'nextCursor': null,
      };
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
    changes.add('$method:$path');
    if (path == 'notifications/preferences') return body!;
    return {};
  }
}

void main() {
  late _FeatureApi api;
  late Session session;
  late Timeline model;
  setUp(() async {
    api = _FeatureApi();
    session = Session(api, _Memory());
    await session.login('login', {});
    session.userId = '507f1f77bcf86cd799439012';
    model = Timeline(Social(session));
  });

  testWidgets('Member search sends a connection request', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        home: Scaffold(body: Directory(model)),
      ),
    );
    await tester.pumpAndSettle();
    await tester.dragUntilVisible(
      find.text('Connect'),
      find.byType(ListView),
      const Offset(0, -160),
    );
    await tester.tap(find.text('Connect'));
    await tester.pumpAndSettle();
    expect(api.changes, contains('request:${_FeatureApi.peer}'));
    expect(find.text('Requested'), findsOneWidget);
  });

  testWidgets('Connection tabs call incoming, outgoing and accepted lists', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: ConnectionsPage(model)),
    );
    await tester.pumpAndSettle();
    expect(find.text('No incoming requests'), findsOneWidget);
    await tester.tap(find.text('Sent'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Connected'));
    await tester.pumpAndSettle();
    expect(
      api.calls.any((path) => path.contains('direction=incoming')),
      isTrue,
    );
    expect(
      api.calls.any((path) => path.contains('direction=outgoing')),
      isTrue,
    );
    expect(api.calls.any((path) => path.startsWith('connections?')), isTrue);
  });

  testWidgets('Notification can be marked seen and preference saved', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: NotificationsPage(model)),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('New message'));
    await tester.pumpAndSettle();
    expect(api.changes, contains('PUT:notifications/seen/${_FeatureApi.peer}'));
    await tester.dragUntilVisible(
      find.text('Preferences'),
      find.byType(ListView),
      const Offset(0, -180),
    );
    final messages = find.widgetWithText(SwitchListTile, 'Messages');
    await tester.scrollUntilVisible(messages, 180);
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, -160));
    await tester.pumpAndSettle();
    await tester.tap(messages);
    await tester.pumpAndSettle();
    expect(api.changes, contains('PUT:notifications/preferences'));
  });

  testWidgets('Event cancellation notice opens city groups', (tester) async {
    api.serviceNotice = true;
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: NotificationsPage(model)),
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('City networking evening'), findsOneWidget);
    await tester.tap(find.text('Event cancelled'));
    await tester.pumpAndSettle();
    expect(api.changes, contains('PUT:notifications/seen/${_FeatureApi.peer}'));
    expect(find.text('City groups & events'), findsOneWidget);
  });

  testWidgets('Event reminder notice opens city groups', (tester) async {
    api.serviceNotice = true;
    api.serviceNoticeKind = 'event-reminder';
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: NotificationsPage(model)),
    );
    await tester.pumpAndSettle();
    expect(find.textContaining('City networking evening'), findsOneWidget);
    await tester.tap(find.text('Event coming up'));
    await tester.pumpAndSettle();
    expect(api.changes, contains('PUT:notifications/seen/${_FeatureApi.peer}'));
    expect(find.text('City groups & events'), findsOneWidget);
  });

  testWidgets(
    'Dark compact notifications show unread state and alert preview',
    (tester) async {
      tester.view.physicalSize = const Size(320, 640);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(
        MaterialApp(theme: HbnTheme.dark, home: NotificationsPage(model)),
      );
      await tester.pumpAndSettle();
      expect(
        find.text('1 new update in your recent activity.'),
        findsOneWidget,
      );
      expect(find.text('ALERT PREVIEW'), findsOneWidget);
      await tester.tap(find.text('Unread'));
      await tester.pumpAndSettle();
      expect(find.text('New message'), findsOneWidget);
      await tester.scrollUntilVisible(find.text('New message'), 120);
      await tester.tap(find.text('New message'));
      await tester.pumpAndSettle();
      expect(find.text('No unread updates'), findsOneWidget);
    },
  );

  testWidgets('Review form submits to the member review endpoint', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        home: ReviewsPage(session, _FeatureApi.peer),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Write a review'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField),
      'Reliable and thoughtful partner.',
    );
    await tester.tap(find.text('Publish review'));
    await tester.pumpAndSettle();
    expect(api.changes, contains('review:5'));
  });

  testWidgets('Business lead form sends to an accepted connection', (
    tester,
  ) async {
    api.leadConnection = true;
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: BusinessLeadsPage(session)),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Send lead'));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(DropdownButtonFormField<String>));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Connected member').last);
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField).at(0),
      'Packaging opportunity',
    );
    await tester.enterText(
      find.byType(TextFormField).at(1),
      'A local retailer needs packaging this quarter.',
    );
    await tester.ensureVisible(find.text('Send lead'));
    await tester.tap(find.text('Send lead'));
    await tester.pumpAndSettle();
    expect(
      api.changes,
      contains('lead:${_FeatureApi.peer}:Packaging opportunity'),
    );
  });
  testWidgets('One-to-one meeting asks the connected member to confirm', (
    tester,
  ) async {
    api.leadConnection = true;
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: NetworkingPage(session)),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('Record meeting'));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(DropdownButtonFormField<String>));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Connected member').last);
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField),
      'Discuss regional supply options',
    );
    await tester.tap(find.text('Choose meeting date'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OK'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Request confirmation'));
    await tester.tap(find.text('Request confirmation'));
    await tester.pumpAndSettle();
    expect(
      api.changes,
      contains('meeting:${_FeatureApi.peer}:Discuss regional supply options'),
    );
  });
  testWidgets(
    'Closed business submits rupees as minor units for peer confirmation',
    (tester) async {
      api.wonLead = true;
      await tester.pumpWidget(
        MaterialApp(theme: HbnTheme.light, home: NetworkingPage(session)),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('Closed business'));
      await tester.pumpAndSettle();
      await tester.tap(find.byTooltip('Record closed business'));
      await tester.pumpAndSettle();
      await tester.tap(find.byType(DropdownButtonFormField<String>));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Packaging opportunity').last);
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextFormField), '5000.25');
      await tester.tap(find.text('Choose deal date'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('OK'));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Request confirmation'));
      await tester.tap(find.text('Request confirmation'));
      await tester.pumpAndSettle();
      expect(api.changes, contains('deal:${_FeatureApi.peer}:500025'));
    },
  );
}
