import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:image/image.dart' as img;
import 'package:members/auth/session.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/feed/social.dart';
import 'package:members/profile/profile_api.dart';
import 'package:members/profile/profile_page.dart';
import 'package:members/network.dart';
import 'auth_test.dart' show Server, Memory;

const person = <String, dynamic>{
  'userId': 'self',
  'displayName': 'Anika Shah',
  'fullName': 'Anika Shah',
  'headline': 'Founder, Studio Loom',
  'city': 'Pune',
  'countryCode': 'IN',
  'bio':
      'I work with independent weavers to make small collections of handwoven textiles.',
  'visibility': 'members',
  'locationVisibility': 'private',
};
const company = <String, dynamic>{
  'userId': 'self',
  'businessName': 'Studio Loom',
  'industry': 'Textiles',
  'businessType': 'product_based',
  'category': 'Home goods',
  'countryCode': 'IN',
  'description': 'Handwoven fabrics for contemporary homes.',
  'verificationStatus': 'verified',
  'contactEmail': 'hello@example.com',
  'contactPhone': '+919876543210',
  'addressLine1': 'Sample Street',
  'postalCode': '411001',
  'website': 'https://example.com',
  'visibility': 'members',
  'contactVisibility': 'private',
  'productsAndServices': ['Fabric', 'Cushions'],
};

class ProfileServer extends Server {
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async {
    if (path.contains('?')) return {'items': []};
    return super.call(path, body: body, bearer: bearer);
  }
}

void main() {
  late Server server;
  late Session session;
  late ProfileApi api;
  late List<http.Request> requests;
  late Json? profile, business;
  setUp(() async {
    server = ProfileServer();
    session = Session(server, Memory())..userId = 'self';
    await session.login('login', {});
    requests = [];
    profile = person;
    business = company;
    api = ProfileApi(
      session,
      () => MockClient((req) async {
        requests.add(req);
        expect(req.url.host, 'api.hindubusinessnetwork.in');
        expect(req.headers['X-Client-Type'], 'mobile');
        expect(req.headers['Authorization'], 'Bearer access1');
        final brand = req.url.path.endsWith('business-profile');
        if (req.method == 'GET') {
          return http.Response(jsonEncode(brand ? business : profile), 200);
        }
        if (req.headers['content-type']!.startsWith('multipart/')) {
          return http.Response(jsonEncode(company), 201);
        }
        final values = jsonDecode(req.body) as Json;
        return http.Response(
          jsonEncode({
            'userId': 'self',
            ...?(brand ? business : profile),
            ...values,
          }),
          200,
        );
      }),
    );
  });

  Future<void> start(WidgetTester t) async {
    await t.pumpWidget(
      MaterialApp(
        theme: HbnTheme.light,
        darkTheme: HbnTheme.dark,
        home: Scaffold(
          body: MyProfile(api: api, model: Timeline(Social(session))),
        ),
      ),
    );
    await t.pumpAndSettle();
    await t.ensureVisible(find.text('About'));
    await t.pumpAndSettle();
    await t.tap(find.text('About'));
    await t.pumpAndSettle();
  }

  Future<void> tap(WidgetTester t, Finder f) async {
    await t.pumpAndSettle();
    await t.ensureVisible(f);
    await t.pumpAndSettle();
    await t.tap(f);
    await t.pumpAndSettle();
  }

  testWidgets('Member edits send only changed fields and refresh the profile', (
    t,
  ) async {
    await start(t);
    expect(find.text('Anika Shah'), findsOneWidget);
    expect(find.text('Studio Loom'), findsOneWidget);
    await tap(t, find.text('Edit profile'));
    await t.enterText(find.byType(TextFormField).at(1), 'A. Shah');
    t.view.viewInsets = const FakeViewPadding(bottom: 240);
    addTearDown(t.view.resetViewInsets);
    await t.pumpAndSettle();
    expect(find.text('Save').hitTestable(), findsOneWidget);
    await tap(t, find.text('Save'));
    expect(requests.last.method, 'PATCH');
    expect(requests.last.url.path, '/api/v1/members/me/profile');
    expect(jsonDecode(requests.last.body), {'displayName': 'A. Shah'});
    expect(find.text('A. Shah'), findsOneWidget);
  });

  testWidgets(
    'Business edit keeps contact, visibility and verification fields untouched',
    (t) async {
      await start(t);
      await tap(t, find.text('Edit business details'));
      await t.enterText(find.byType(TextFormField).first, 'New Studio');
      await tap(t, find.text('Save changes'));
      expect(requests.last.method, 'PATCH');
      expect(requests.last.url.path, '/api/v1/members/me/business-profile');
      expect(jsonDecode(requests.last.body), {'businessName': 'New Studio'});
      expect(find.text('New Studio'), findsOneWidget);
    },
  );

  testWidgets(
    'Profile setup validates required fields and keeps sharing private',
    (t) async {
      profile = null;
      business = null;
      await start(t);
      await tap(t, find.text('Create profile'));
      await tap(t, find.byType(FilledButton));
      expect(find.text('Enter your full name.'), findsOneWidget);
      await t.enterText(find.byType(TextFormField).first, 'Member Name');
      await t.enterText(find.byType(TextFormField).at(1), 'Studio');
      await tap(t, find.byType(FilledButton));
      expect(requests.last.method, 'POST');
      expect(jsonDecode(requests.last.body), {
        'fullName': 'Member Name',
        'displayName': 'Studio',
        'visibility': 'members',
        'locationVisibility': 'private',
      });
    },
  );

  testWidgets(
    'A failed profile request can retry without reloading the business',
    (t) async {
      var reads = 0;
      var businessReads = 0;
      api = ProfileApi(
        session,
        () => MockClient((req) async {
          if (req.url.path.endsWith('business-profile')) {
            businessReads++;
            return http.Response(jsonEncode(company), 200);
          }
          if (++reads == 1) return http.Response('', 503);
          return http.Response(jsonEncode(person), 200);
        }),
      );
      await start(t);
      expect(find.text('Studio Loom'), findsOneWidget);
      await tap(t, find.text('Retry'));
      expect(find.text('Anika Shah'), findsOneWidget);
      expect(businessReads, 1);
    },
  );
  test(
    'Business creation requires a checked logo and filters staff fields',
    () async {
      await expectLater(
        api.save(ProfileKind.business, company, create: true),
        throwsA(isA<Problem>()),
      );
      expect(requests, isEmpty);
      final photo = Photo.validate(
        img.encodePng(img.Image(width: 4, height: 4)),
      );
      await api.save(ProfileKind.business, company, create: true, logo: photo);
      final req = requests.single;
      expect(req.method, 'POST');
      final data = latin1.decode(req.bodyBytes);
      expect(data, contains('name="logo"'));
      expect(data, contains('name="productsAndServices[0]"'));
      expect(data, isNot(contains('verificationStatus')));
      expect(data, isNot(contains('userId')));
    },
  );

  test(
    'Expired token refreshes once and mismatched data is never displayed',
    () async {
      var calls = 0;
      final testApi = ProfileApi(
        session,
        () => MockClient((req) async {
          if (++calls == 1) return http.Response('', 401);
          expect(req.headers['Authorization'], 'Bearer access2');
          return http.Response('{"userId":"someone-else"}', 200);
        }),
      );
      await expectLater(
        testApi.read(ProfileKind.personal),
        throwsA(isA<Problem>()),
      );
      expect(calls, 2);
    },
  );
  testWidgets(
    'Compact dark profiles support large text and missing logo errors',
    (t) async {
      t.view.physicalSize = const Size(320, 568);
      t.view.devicePixelRatio = 1;
      addTearDown(t.view.reset);
      t.platformDispatcher.platformBrightnessTestValue = Brightness.dark;
      t.platformDispatcher.textScaleFactorTestValue = 2;
      addTearDown(t.platformDispatcher.clearPlatformBrightnessTestValue);
      addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
      profile = null;
      business = null;
      await start(t);
      await t.dragUntilVisible(
        find.text('Add business'),
        find.byType(ListView),
        const Offset(0, -180),
      );
      await tap(t, find.text('Add business'));
      await tap(t, find.byType(FilledButton));
      expect(find.text('Choose a business logo to continue.'), findsOneWidget);
      expect(t.takeException(), isNull);
    },
  );
}
