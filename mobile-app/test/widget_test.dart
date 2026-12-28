import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:image/image.dart' as img;
import 'package:members/main.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/auth/session.dart';
import 'package:members/network.dart';
import 'package:members/feed/social.dart';
import 'auth_test.dart' show Server, Memory;

Json post(String id, {String text = 'A fresh update'}) => {
  'id': id,
  'authorId': 'self',
  'content': text,
  'createdAt': '2026-12-14T00:00:00Z',
  'visibility': 'members',
  'likes': 0,
  'comments': 0,
};

class Backend extends Server {
  final requests = <String>[];
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async {
    if (path.startsWith('follow')) return {'items': []};
    if (path.startsWith('posts/') || path.startsWith('directory')) {
      requests.add(path);
      expect(bearer, 'access$count');
      if (offline) throw const Problem('Offline');
      if (path.startsWith('posts/feed')) {
        return path.contains('cursor=')
            ? {
                'items': [post('1'), post('2', text: 'Older')],
              }
            : {
                'items': [post('1')],
                'nextCursor': 'next==',
              };
      }
      if (path.startsWith('directory')) {
        return {
          'items': path.contains('q=none')
              ? []
              : [
                  {'displayName': 'Studio', 'headline': 'Design'},
                ],
        };
      }
      return {'items': []};
    }
    return super.call(path, body: body, bearer: bearer);
  }
}

void main() {
  late Backend server;
  late Social api;
  late Session session;
  late List<http.Request> writes;
  setUp(() async {
    writes = [];
    server = Backend();
    session = Session(server, Memory());
    await session.login('login', {});
    session.userId = 'self';
    api = Social(
      session,
      client: () => MockClient((request) async {
        final path = request.url.path;
        expect(request.headers['Authorization'], 'Bearer access1');
        expect(request.headers['X-Client-Type'], 'mobile');
        if (path.startsWith('/api/v1/members/me/')) {
          return http.Response('', 200);
        }
        writes.add(request);
        if (path.endsWith('/image')) return http.Response.bytes([1, 2], 200);
        if (path.endsWith('/reaction')) {
          return http.Response(
            jsonEncode({'liked': request.method == 'POST'}),
            200,
          );
        }
        if (path.endsWith('/comments')) {
          return http.Response(
            jsonEncode(post('c', text: jsonDecode(request.body)['content'])),
            201,
          );
        }
        return http.Response(
          jsonEncode(
            post(
              '3',
              text: request.headers['content-type']!.startsWith('multipart')
                  ? 'Photo'
                  : jsonDecode(request.body)['content'],
            ),
          ),
          201,
        );
      }),
    );
  });
  test('Cursor encoding, deduplication, refresh and retry', () async {
    final model = Timeline(api);
    await model.load();
    await model.load(more: true);
    expect(server.requests, [
      'posts/feed?limit=10',
      'posts/feed?limit=10&cursor=next%3D%3D',
    ]);
    expect(model.posts.length, 2);
    server.offline = true;
    await model.load();
    expect(model.error, 'Offline');
    expect(model.posts.length, 2);
    server.offline = false;
    await model.load();
    expect(model.posts.length, 1);
  });
  test(
    'Photo checks, multipart upload and protected photo retrieval',
    () async {
      expect(() => Photo.validate(Uint8List(8)), throwsA(isA<Problem>()));
      expect(() => Photo.validate(Uint8List(5242881)), throwsA(isA<Problem>()));
      final photo = Photo.validate(
        img.encodePng(img.Image(width: 5, height: 4)),
      );
      await api.publish('Our collection', 'members', photo);
      final req = writes.single;
      expect(req.url.path, '/api/v1/posts');
      final body = latin1.decode(req.bodyBytes);
      for (final part in [
        'name="image"',
        'image/png',
        'Our collection',
        'name="visibility"',
        'members',
      ]) {
        expect(body, contains(part));
      }
      expect(await api.image('3'), [1, 2]);
      expect(writes.last.url.path, '/api/v1/posts/3/image');
    },
  );
  test(
    '401 refreshes once while ambiguous failures never replay writes',
    () async {
      var calls = 0;
      final repo = Social(
        session,
        client: () => MockClient((r) async {
          calls++;
          if (calls == 1) return http.Response('', 401);
          expect(r.headers['Authorization'], 'Bearer access2');
          throw http.ClientException('timeout');
        }),
      );
      await expectLater(
        repo.publish('New', 'members', null),
        throwsA(isA<Problem>()),
      );
      expect(calls, 2);
    },
  );
  Future<void> start(WidgetTester t) async {
    await t.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        darkTheme: HbnTheme.dark,
        home: Home(email: 'demo@example.com', logout: () {}, api: api),
      ),
    );
    await t.pumpAndSettle();
  }

  Future<void> tap(WidgetTester t, Finder f) async {
    await t.ensureVisible(f);
    await t.pumpAndSettle();
    await t.tap(f);
    await t.pumpAndSettle();
  }

  Future<void> openFind(WidgetTester t) async {
    await t.scrollUntilVisible(find.text('Find members'), 180);
    await tap(t, find.text('Find members'));
  }

  testWidgets('Small phone member search uses the directory', (t) async {
    t.view.physicalSize = const Size(320, 568);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await start(t);
    await openFind(t);
    await t.dragUntilVisible(
      find.text('Studio'),
      find.byType(ListView).first,
      const Offset(0, -160),
    );
    expect(find.text('Studio'), findsOneWidget);
    await t.dragUntilVisible(
      find.byType(TextField).first,
      find.byType(ListView).first,
      const Offset(0, 160),
    );
    await t.enterText(find.byType(TextField), 'none');
    await t.pump(const Duration(milliseconds: 500));
    await t.pumpAndSettle();
    expect(find.text('No matching members.'), findsOneWidget);
  });
  testWidgets('Like, unlike, bookmark and unbookmark', (t) async {
    await start(t);
    await tap(t, find.text('Feed'));
    await tap(t, find.byTooltip('Like').first);
    expect(find.text('1 like'), findsOneWidget);
    await tap(t, find.byTooltip('Unlike'));
    expect(writes.last.method, 'DELETE');
    await tap(t, find.byTooltip('Bookmark').first);
    await tap(t, find.text('Dashboard').last);
    await tap(t, find.byTooltip('Settings'));
    await tap(t, find.text('Saved'));
    await tap(t, find.byTooltip('Remove bookmark'));
    expect(find.textContaining('Bookmark a post'), findsOneWidget);
  });
  testWidgets('Post, reply and review own posts', (t) async {
    await start(t);
    await tap(t, find.byTooltip('New post'));
    expect(t.widget<FilledButton>(find.byType(FilledButton)).onPressed, isNull);
    await t.enterText(find.byType(TextField), 'New text');
    await t.pump();
    await tap(t, find.text('Post'));
    expect(find.text('New text'), findsOneWidget);
    expect(jsonDecode(writes.first.body)['visibility'], 'members');
    await tap(t, find.text('0 comments').first);
    await t.enterText(find.byType(TextField), 'Great');
    await t.pump();
    await tap(t, find.byTooltip('Send comment'));
    expect(find.text('Great'), findsOneWidget);
    expect(writes.last.url.path, '/api/v1/posts/3/comments');
    await t.pageBack();
    await t.pumpAndSettle();
    await tap(t, find.text('Dashboard').last);
    await tap(t, find.byTooltip('Settings'));
    await tap(t, find.text('My posts'));
    expect(find.text('1 comment'), findsOneWidget);
  });
  testWidgets(
    'Post audience can change without publishing and account can be dismissed',
    (t) async {
      await start(t);
      expect(find.text('Saved'), findsNothing);
      expect(find.text('My posts'), findsNothing);
      expect(find.text('Chats'), findsOneWidget);
      await tap(t, find.text('Profile'));
      expect(find.text('About'), findsOneWidget);
      await tap(t, find.text('Dashboard').last);
      await tap(t, find.byTooltip('Settings'));
      await t.dragUntilVisible(
        find.text('Sign out'),
        find.byType(ListView),
        const Offset(0, -180),
      );
      expect(find.text('demo@example.com'), findsOneWidget);
      await tap(t, find.text('Sign out'));
      await tap(t, find.text('Cancel'));
      await t.pageBack();
      await t.pumpAndSettle();
      await tap(t, find.text('Feed'));
      await tap(t, find.byTooltip('New post'));
      await tap(t, find.text('Public'));
      expect(
        find.text('Anyone with the link can see this post.'),
        findsOneWidget,
      );
      await tap(t, find.byTooltip('Close'));
      expect(writes, isEmpty);
      await tap(t, find.text('0 likes').first);
      expect(find.text('No visible likes yet.'), findsOneWidget);
      await t.pageBack();
      await t.pumpAndSettle();
    },
  );

  testWidgets('Search survives the keyboard and clear restores results', (
    t,
  ) async {
    t.view.physicalSize = const Size(320, 568);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await start(t);
    await openFind(t);
    await t.enterText(find.byType(TextField), 'none');
    t.view.viewInsets = const FakeViewPadding(bottom: 210);
    await t.pump(const Duration(milliseconds: 500));
    await t.pumpAndSettle();
    expect(find.text('none'), findsOneWidget);
    await tap(t, find.byTooltip('Clear search'));
    await t.pump(const Duration(milliseconds: 500));
    await t.pumpAndSettle();
    t.view.resetViewInsets();
    await t.pumpAndSettle();
    expect(find.text('Studio'), findsOneWidget);
    expect(t.takeException(), isNull);
  });

  testWidgets('Dark feed, saved state and composer support large type', (
    t,
  ) async {
    t.view.physicalSize = const Size(320, 568);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    t.platformDispatcher.platformBrightnessTestValue = Brightness.dark;
    t.platformDispatcher.textScaleFactorTestValue = 2;
    addTearDown(t.platformDispatcher.clearPlatformBrightnessTestValue);
    addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
    await start(t);
    expect(Theme.of(t.element(find.byType(Home))).brightness, Brightness.dark);
    await tap(t, find.byTooltip('Settings'));
    await t.dragUntilVisible(
      find.text('Saved'),
      find.byType(ListView),
      const Offset(0, -120),
    );
    await tap(t, find.text('Saved'));
    expect(find.text('Saved posts'), findsOneWidget);
    await t.dragUntilVisible(
      find.textContaining('Bookmark a post'),
      find.byType(ListView),
      const Offset(0, -140),
    );
    await t.pumpAndSettle();
    expect(find.textContaining('Bookmark a post'), findsOneWidget);
    await t.pageBack();
    await t.pumpAndSettle();
    await tap(t, find.byTooltip('New post'));
    await t.enterText(find.byType(TextField), 'Large text preview');
    await t.pumpAndSettle();
    expect(find.text('Post'), findsOneWidget);
    expect(t.takeException(), isNull);
  });

  testWidgets('Button feedback follows reduced motion', (t) async {
    for (final reduced in [false, true]) {
      await t.pumpWidget(
        MaterialApp(
          theme: HbnTheme.light,
          home: MediaQuery(
            data: MediaQueryData(disableAnimations: reduced),
            child: Scaffold(
              body: HbnPrimaryButton(label: 'Continue', onPressed: () {}),
            ),
          ),
        ),
      );
      await t.pumpAndSettle();
      final button = find.byType(FilledButton);
      final pointer = await t.startGesture(t.getCenter(button));
      await t.pump(const Duration(milliseconds: 120));
      final scales = t.widgetList<AnimatedScale>(
        find.descendant(of: button, matching: find.byType(AnimatedScale)),
      );
      expect(scales.any((s) => s.scale < 1), !reduced);
      await pointer.up();
      await t.pumpAndSettle();
    }
  });
}
