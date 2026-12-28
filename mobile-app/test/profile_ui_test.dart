import 'dart:async';
import 'dart:convert';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:image/image.dart' as img;
import 'package:members/auth/session.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/core/member_widgets.dart';
import 'package:members/main.dart';
import 'package:members/feed/social.dart';
import 'package:members/profile/profile_photo.dart';
import 'package:members/profile/delete_request.dart';
import 'package:members/profile/account_info.dart';
import 'auth_test.dart' show Memory, Server;
import 'profile_test.dart' show person, company;
import 'widget_test.dart' show post;

class ProfileBackend extends Server {
  final reads = <String>[];
  Completer<Json>? loading;
  bool offlineDetails = false;
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async {
    if (path.startsWith('auth/')) {
      return super.call(path, body: body, bearer: bearer);
    }
    reads.add(path);
    expect(bearer, 'access1');
    if (path.startsWith('posts/feed')) {
      if (loading != null) return loading!.future;
      if (path.contains('cursor=')) {
        return {
          'items': [post('b', text: 'My older post')],
        };
      }
      return {
        'items': [
          post('a', text: 'New collection arriving this weekend.'),
          {...post('c', text: 'A different member'), 'authorId': 'peer'},
        ],
        'nextCursor': 'b',
      };
    }
    if (path.startsWith('followers')) {
      return {
        'items': List.filled(12, {'displayName': 'Guest', 'userId': 'peer'}),
      };
    }
    if (path.startsWith('following')) {
      return {
        'items': List.filled(8, {'displayName': 'Test', 'userId': 'peer'}),
      };
    }
    if (path.startsWith('directory')) {
      return {
        'items': [
          {'userId': 'peer', 'displayName': 'Other member'},
        ],
      };
    }
    if (path == 'members/peer/profile') {
      return {
        'userId': 'peer',
        'displayName': 'Other member',
        'bio': 'Member introduction',
      };
    }
    if (path == 'members/peer/business-profile') {
      return {'userId': 'peer', 'businessName': 'Shared business'};
    }
    if (path == 'notifications') {
      if (offlineDetails) throw const Problem('Offline');
      return {
        'pendingRequests': 3,
        'receivedReviews': 5,
        'conversations': [
          {'unread': 4},
        ],
      };
    }
    return {'items': []};
  }
}

Future<void> tap(WidgetTester t, Finder f) async {
  await t.ensureVisible(f);
  await t.pumpAndSettle();
  await t.tap(f);
  await t.pumpAndSettle();
}

void main() {
  late ProfileBackend server;
  late Session session;
  late Social api;
  setUp(() async {
    server = ProfileBackend();
    session = Session(server, Memory())..userId = 'self';
    await session.login('login', {});
    api = Social(
      session,
      client: () => MockClient(
        (r) async => http.Response(
          jsonEncode(
            r.url.path.endsWith('business-profile') ? company : person,
          ),
          200,
        ),
      ),
    );
  });
  Future<void> start(WidgetTester t) async {
    await t.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        home: Home(email: 'demo@example.com', logout: () {}, api: api),
      ),
    );
    await t.pumpAndSettle();
  }

  Future<void> openFind(WidgetTester t) async {
    await t.scrollUntilVisible(find.text('Find members'), 180);
    await tap(t, find.text('Find members'));
  }

  testWidgets(
    'Profile uses all visible feed pages and shows only authored posts',
    (t) async {
      await start(t);
      await tap(t, find.text('Profile'));
      expect(find.text('12'), findsOneWidget);
      expect(find.text('8'), findsOneWidget);
      expect(find.text('2'), findsOneWidget);
      expect(find.text('A different member'), findsNothing);
      await t.dragUntilVisible(
        find.text('My older post'),
        find.byType(ListView),
        const Offset(0, -180),
      );
      expect(find.text('My older post'), findsOneWidget);
      expect(server.reads, contains('posts/feed?limit=50&cursor=b'));
    },
  );
  testWidgets(
    'Find opens read-only peer details without private follow lists',
    (t) async {
      await start(t);
      await openFind(t);
      await tap(t, find.text('Other member'));
      expect(find.text('Member introduction'), findsOneWidget);
      await tap(t, find.text('About'));
      expect(find.text('Shared business'), findsOneWidget);
      expect(find.text('Edit profile'), findsNothing);
      expect(find.text('Edit business details'), findsNothing);
      expect(find.text('demo@example.com'), findsNothing);
      expect(server.reads.where((p) => p.startsWith('follow')), isEmpty);
    },
  );
  testWidgets('Find search updates results and clears the query', (t) async {
    await start(t);
    await openFind(t);
    expect(find.text('Explore members'), findsOneWidget);
    expect(find.text('Other member'), findsOneWidget);
    await t.enterText(find.byType(TextField), 'Other');
    await t.pump(const Duration(milliseconds: 450));
    await t.pumpAndSettle();
    expect(find.text('Search results'), findsOneWidget);
    expect(server.reads.where((p) => p.contains('q=Other')), isNotEmpty);
    await tap(t, find.byTooltip('Clear search'));
    expect(find.text('Explore members'), findsOneWidget);
  });
  testWidgets('Feed skeleton is replaced after the request completes', (
    t,
  ) async {
    server.loading = Completer<Json>();
    await t.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        home: Home(email: 'demo@example.com', logout: () {}, api: api),
      ),
    );
    await t.tap(find.text('Feed'));
    await t.pump(const Duration(milliseconds: 320));
    expect(find.byType(Skeleton), findsOneWidget);
    server.loading!.complete({'items': []});
    await t.pumpAndSettle();
    expect(find.byType(Skeleton), findsNothing);
    expect(find.text('No posts yet'), findsOneWidget);
  });
  testWidgets('Skeleton respects reduced motion', (t) async {
    await t.pumpWidget(
      const MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(disableAnimations: true),
          child: Scaffold(body: Skeleton(LoadingShape.profile)),
        ),
      ),
    );
    await t.pumpAndSettle();
    expect(t.binding.hasScheduledFrame, isFalse);
  });
  testWidgets(
    'Deletion form requires acknowledgement and supports cancellation',
    (t) async {
      await t.pumpWidget(
        MaterialApp(theme: HbnTheme.light, home: const DeleteRequest()),
      );
      await t.dragUntilVisible(
        find.text('Prefer not to say'),
        find.byType(ListView),
        const Offset(0, -180),
      );
      await tap(t, find.text('Prefer not to say'));
      await t.dragUntilVisible(
        find.text('Review request'),
        find.byType(ListView),
        const Offset(0, -180),
      );
      expect(
        t.widget<FilledButton>(find.byType(FilledButton)).onPressed,
        isNull,
      );
      await tap(t, find.byType(Checkbox));
      await tap(t, find.text('Review request'));
      expect(find.text('Review your request'), findsOneWidget);
      expect(find.text('Open email'), findsOneWidget);
      await tap(t, find.text('Cancel'));
      expect(find.text('Review request'), findsOneWidget);
      expect(server.reads, isEmpty);
    },
  );
  testWidgets('Notifications offer retry after failed loading', (t) async {
    server.offlineDetails = true;
    await t.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        home: AccountInfo(session, membership: false),
      ),
    );
    await t.pumpAndSettle();
    server.offlineDetails = false;
    await tap(t, find.text('Retry'));
    expect(find.text('4'), findsOneWidget);
  });
  testWidgets('Tab photo falls back and responds to local changes', (t) async {
    final photo = ProfilePhoto(session.vault, 'self');
    await t.pumpWidget(
      MaterialApp(home: Scaffold(body: FramedPhoto(photo, size: 24))),
    );
    expect(find.byIcon(CupertinoIcons.person_fill), findsOneWidget);
    photo.value = thumbnail(img.encodePng(img.Image(width: 120, height: 80)));
    await t.pump();
    expect(find.byType(Image), findsOneWidget);
    expect(img.decodeJpg(photo.value!)!.width, 256);
    await session.vault.save('avatar_self', base64Encode(photo.value!));
    final other = ProfilePhoto(session.vault, 'other');
    await other.restore();
    expect(other.value, isNull);
    photo.value = null;
    await t.pump();
    expect(find.byIcon(CupertinoIcons.person_fill), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    photo.dispose();
    other.dispose();
  });
}
