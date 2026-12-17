import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:members/auth/session.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/feed/social.dart';
import 'package:members/main.dart';
import 'package:members/chat/inbox.dart';
import 'package:members/chat/chat_api.dart';
import 'auth_test.dart' show Server, Memory;

class ChatServer extends Server {
  bool premium = true, empty = false, failSend = false;
  final writes = <Json>[];
  final requests = <String>[];
  static const names = {
    'p1': 'Anika Shah',
    'p2': 'Dev Mehta',
    'p3': 'Mira Kapoor',
    'p4': 'Rohan Joshi',
    'p5': 'Tara Nair',
  };
  static const texts = [
    'Can you share the lookbook?',
    'Let’s meet on Friday.',
    'That works for me!',
    'Thanks for the introduction.',
    'The samples arrived today.',
  ];
  Json message(String peer, int id, String text, {bool mine = false}) => {
    'id': '$peer$id',
    'senderId': mine ? 'self' : peer,
    'recipientId': mine ? peer : 'self',
    'text': text,
    'createdAt': DateTime.now()
        .subtract(Duration(minutes: (5 - id) * 4))
        .toUtc()
        .toIso8601String(),
    if (id != 4) 'readAt': 'earlier',
  };
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async {
    if (path.startsWith('auth/')) {
      return super.call(path, body: body, bearer: bearer);
    }
    expect(bearer, 'access1');
    requests.add(path);
    final url = Uri.parse(path);
    final parts = url.pathSegments;
    if (parts.first == 'posts') return {'items': []};
    if (parts.first == 'members') return {'displayName': names[parts[1]]};
    if (parts.first == 'connections') {
      return {
        'items': [
          {'otherMemberId': 'p1'},
        ],
      };
    }
    if (!premium) throw const Problem('Premium', 403);
    if (parts.length == 1) {
      return {
        'items': [
          if (!empty)
            for (final (i, id) in names.keys.indexed)
              {
                'peerId': id,
                'unread': i == 0 ? 1 : 0,
                'lastMessageId': '${id}4',
                'updatedAt': DateTime.now()
                    .subtract(Duration(minutes: 4 + i * 47))
                    .toUtc()
                    .toIso8601String(),
              },
        ],
      };
    }
    final id = parts[1];
    if (body != null) {
      writes.add(body);
      if (failSend) throw const Problem('Offline');
      return message(id, 5, body['text'], mine: true)..remove('readAt');
    }
    if (url.queryParameters['before'] == 'p12') {
      return {
        'items': [message(id, 1, 'First conversation')],
      };
    }
    return {
      'items': [
        message(id, 4, texts[names.keys.toList().indexOf(id)]),
        if (url.queryParameters['limit'] != '1') ...[
          message(
            id,
            3,
            'Yes, the collection is ready. We have two new designs in indigo.',
            mine: true,
          ),
          message(id, 2, 'Hi! Are the new samples in?'),
        ],
      ],
      'nextCursor': '${id}2',
    };
  }
}

void main() {
  late ChatServer server;
  late Social social;
  late List<String> receipts;
  setUp(() async {
    server = ChatServer();
    receipts = [];
    final session = Session(server, Memory())..userId = 'self';
    await session.login('login', {});
    social = Social(
      session,
      client: () => MockClient((request) async {
        expect(request.method, 'PUT');
        expect(request.headers['Authorization'], 'Bearer access1');
        expect(request.headers['X-Client-Type'], 'mobile');
        receipts.add(request.url.path);
        return http.Response('{"state":"read"}', 200);
      }),
    );
  });
  Future<void> start(WidgetTester t) async {
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await t.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        darkTheme: HbnTheme.dark,
        home: Home(email: 'demo@example.com', logout: () {}, api: social),
      ),
    );
    await t.pumpAndSettle();
    await tap(t, find.text('Chats'));
  }

  testWidgets(
    'Inbox previews, search and unread filtering do not send receipts',
    (t) async {
      await start(t);
      expect(find.text('Anika Shah'), findsOneWidget);
      await tap(t, find.text('Unread'));
      expect(find.text('Dev Mehta'), findsNothing);
      await tap(t, find.text('All'));
      await t.enterText(find.byType(EditableText), 'Dev');
      await t.pumpAndSettle();
      expect(find.text('Anika Shah'), findsNothing);
      expect(find.text('Dev Mehta'), findsOneWidget);
      expect(receipts, isEmpty);
      await t.pumpWidget(const SizedBox());
    },
  );
  testWidgets(
    'History pages and read receipts, send retry keeps UUID and draft',
    (t) async {
      await start(t);
      await tap(t, find.text('Anika Shah'));
      expect(receipts, ['/api/v1/messages/p14/read']);
      await tap(t, find.text('Earlier messages'));
      expect(find.text('First conversation'), findsOneWidget);
      expect(receipts, hasLength(1));
      await t.enterText(find.byType(TextField), '  Sharing soon  ');
      await t.pumpAndSettle();
      server.failSend = true;
      await tap(t, find.byTooltip('Send message'));
      expect(find.textContaining('confirm delivery'), findsOneWidget);
      server.failSend = false;
      await tap(t, find.byTooltip('Send message'));
      expect(server.writes, hasLength(2));
      expect(server.writes.first, server.writes.last);
      expect(server.writes.last['text'], 'Sharing soon');
      expect(
        server.writes.last['clientId'],
        matches(
          RegExp(
            r'^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$',
          ),
        ),
      );
      expect(find.text('Sharing soon'), findsOneWidget);
      expect(find.textContaining('Sent'), findsOneWidget);
      await t.pumpWidget(const SizedBox());
    },
  );
  testWidgets('Background threads wait for foreground before marking read', (
    t,
  ) async {
    await start(t);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    await tap(t, find.text('Anika Shah'));
    expect(receipts, isEmpty);
    t.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await t.pump(const Duration(seconds: 12));
    await t.pumpAndSettle();
    expect(receipts, ['/api/v1/messages/p14/read']);
    await t.pumpWidget(const SizedBox());
  });
  testWidgets('Empty inbox opens the connection picker and a thread', (
    t,
  ) async {
    server.empty = true;
    await start(t);
    expect(find.text('No messages yet'), findsOneWidget);
    await tap(t, find.byTooltip('New message'));
    expect(server.requests, contains('connections?limit=12'));
    await tap(t, find.text('Anika Shah'));
    expect(find.byTooltip('Send message'), findsOneWidget);
    await t.pageBack();
    await t.pumpAndSettle();
    expect(find.text('Messages'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
  });
  testWidgets('Premium restrictions leave no send or compose action', (
    t,
  ) async {
    server.premium = false;
    await start(t);
    expect(find.text('Messaging is a Premium feature'), findsOneWidget);
    expect(find.byTooltip('New message'), findsNothing);
    expect(server.writes, isEmpty);
    await t.pumpWidget(const SizedBox());
  });
  testWidgets('Dark compact chat with large type and keyboard', (t) async {
    t.view.physicalSize = const Size(320, 568);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    t.platformDispatcher.textScaleFactorTestValue = 2;
    addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
    await t.pumpWidget(
      MaterialApp(
        theme: HbnTheme.dark,
        home: Scaffold(body: Inbox(social)),
      ),
    );
    await t.pumpAndSettle();
    await tap(t, find.text('Anika Shah'));
    t.view.viewInsets = const FakeViewPadding(bottom: 240);
    await t.enterText(find.byType(TextField), 'Hello');
    await t.pumpAndSettle();
    expect(find.byTooltip('Send message').hitTestable(), findsOneWidget);
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
  });
  test('Contacts and chats use the correct cursor parameters', () async {
    final api = ChatApi(social);
    await api.list(contacts: true, cursor: 'a=b');
    await api.list(contacts: false, cursor: 'abc');
    expect(server.requests, [
      'connections?limit=12&cursor=a%3Db',
      'conversations?limit=12&before=abc',
    ]);
  });
}

Future<void> tap(WidgetTester t, Finder f) async {
  await t.ensureVisible(f);
  await t.pumpAndSettle();
  await t.tap(f);
  await t.pumpAndSettle();
}
