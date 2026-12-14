import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:image/image.dart' as img;
import 'package:members/main.dart';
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
        writes.add(request);
        final path = request.url.path;
        expect(request.headers['Authorization'], 'Bearer access1');
        expect(request.headers['X-Client-Type'], 'mobile');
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
        home: Home(email: 'demo@example.com', logout: () {}, api: api),
      ),
    );
    await t.pumpAndSettle();
  }

  Future<void> tap(WidgetTester t, Finder f) async {
    await t.ensureVisible(f);
    await t.tap(f);
    await t.pumpAndSettle();
  }

  testWidgets('Small phone member search uses the directory', (t) async {
    t.view.physicalSize = const Size(320, 568);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await start(t);
    await tap(t, find.text('Find'));
    expect(find.text('Studio'), findsOneWidget);
    await t.enterText(find.byType(TextField), 'none');
    await t.pump(const Duration(milliseconds: 500));
    await t.pumpAndSettle();
    expect(find.text('No matching members.'), findsOneWidget);
  });
  testWidgets('Like, unlike, bookmark and unbookmark', (t) async {
    await start(t);
    await tap(t, find.byTooltip('Like').first);
    expect(find.text('1 like'), findsOneWidget);
    await tap(t, find.byTooltip('Unlike'));
    expect(writes.last.method, 'DELETE');
    await tap(t, find.byTooltip('Bookmark').first);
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
    await tap(t, find.text('My posts'));
    expect(find.text('1 comment'), findsOneWidget);
  });
}
