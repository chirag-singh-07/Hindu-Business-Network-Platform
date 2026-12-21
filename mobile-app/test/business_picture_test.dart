import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:image/image.dart' as img;
import 'package:members/auth/session.dart';
import 'package:members/feed/social.dart';
import 'package:members/feed/feed.dart';
import 'package:members/network.dart';
import 'package:members/profile/profile_photo.dart';

import 'auth_test.dart' show Memory, Server;

void main() {
  late Session session;
  setUp(() async {
    session = Session(Server(), Memory())..userId = 'self';
    await session.login('login', {});
  });

  testWidgets('owner and peer business pictures use protected reads', (
    tester,
  ) async {
    final image = img.encodePng(img.Image(width: 24, height: 24));
    final paths = <String>[];
    final api = Social(
      session,
      client: () => MockClient((request) async {
        paths.add(request.url.path);
        expect(request.headers['Authorization'], 'Bearer access1');
        return http.Response.bytes(
          image,
          200,
          headers: {'content-type': 'image/png'},
        );
      }),
    );

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Column(
            children: [
              MemberPicture(api: api, userId: 'self', size: 84),
              MemberPicture(api: api, userId: 'peer', size: 42),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(Image), findsNWidgets(2));
    expect(paths, contains('/api/v1/members/me/business-logo'));
    expect(paths, contains('/api/v1/members/peer/business-logo'));
    await api.businessLogo('peer');
    expect(
      paths.where((path) => path.endsWith('/peer/business-logo')).length,
      1,
    );
  });

  testWidgets('a local photo overrides the business picture', (tester) async {
    final remote = img.encodePng(img.Image(width: 24, height: 24));
    final local = thumbnail(img.encodePng(img.Image(width: 12, height: 12)));
    final photo = ProfilePhoto(session.vault, 'self')..value = local;
    final api = Social(
      session,
      client: () => MockClient((_) async => http.Response.bytes(remote, 200)),
    );
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: MemberPicture(api: api, userId: 'self', size: 84, photo: photo),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final shown = tester.widget<Image>(find.byType(Image));
    expect(
      ((shown.image as ResizeImage).imageProvider as MemoryImage).bytes,
      local,
    );
    await tester.pumpWidget(const SizedBox());
    photo.dispose();
  });

  testWidgets('missing business picture keeps the fallback icon', (
    tester,
  ) async {
    final api = Social(
      session,
      client: () => MockClient((_) async => http.Response('Not found', 404)),
    );
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: MemberPicture(api: api, userId: 'peer', size: 42),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byIcon(CupertinoIcons.person_fill), findsOneWidget);
  });

  testWidgets('a feed post loads its author business picture', (tester) async {
    final image = img.encodePng(img.Image(width: 24, height: 24));
    final paths = <String>[];
    final api = Social(
      session,
      client: () => MockClient((request) async {
        paths.add(request.url.path);
        return http.Response.bytes(image, 200);
      }),
    );
    final model = Timeline(api);
    final post = <String, dynamic>{
      'id': 'post-1',
      'authorId': 'peer',
      'authorName': 'Another member',
      'content': 'A business update',
      'createdAt': '2026-12-20T00:00:00Z',
      'visibility': 'members',
      'likes': 0,
      'comments': 0,
    };
    await tester.pumpWidget(
      MaterialApp(home: Scaffold(body: PostCard(model, post))),
    );
    await tester.pumpAndSettle();
    expect(find.text('Another member'), findsOneWidget);
    expect(find.byType(Image), findsOneWidget);
    expect(paths, contains('/api/v1/members/peer/business-logo'));
    await tester.pumpWidget(const SizedBox());
    model.dispose();
  });
}
