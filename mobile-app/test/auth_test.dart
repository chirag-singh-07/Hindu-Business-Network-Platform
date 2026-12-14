import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/gate.dart';
import 'package:members/auth/session.dart';

class Memory extends Vault {
  final data = <String, String>{};
  @override
  Future<String?> read(String key) async => data[key];
  @override
  Future<void> save(String key, String? value) async {
    if (value == null) {
      data.remove(key);
    } else {
      data[key] = value;
    }
  }
}

class Server extends Api {
  int count = 0;
  String? valid;
  bool offline = false;
  final paths = <String>[];
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async {
    paths.add(path);
    if (offline) throw const Problem('Offline');
    if (path == 'auth/refresh' || path == 'auth/logout') {
      if (valid == null || body?['refreshToken'] != valid) {
        throw const Problem('Expired', 401);
      }
      valid = null;
    }
    if (['auth/refresh', 'auth/login', 'auth/verify-email'].contains(path)) {
      count++;
      valid = 'refresh$count';
      return {'refreshToken': valid, 'accessToken': 'access$count'};
    }
    if (body == null) {
      if (bearer != 'access$count') throw const Problem('Token expired', 401);
      return {'role': 'member', 'email': 'demo@example.com'};
    }
    return {};
  }
}

void main() {
  late Memory vault;
  late Server api;
  setUp(() {
    vault = Memory();
    api = Server();
  });
  test(
    'Restart rotates stored token, concurrent checks share one refresh, logout clears it',
    () async {
      final session = Session(api, vault);
      await session.login('login', {});
      expect(vault.data, {'refresh': 'refresh1'});
      final reopened = Session(api, vault);
      expect(await Future.wait([reopened.check(), reopened.check()]), [
        'demo@example.com',
        'demo@example.com',
      ]);
      expect(api.count, 2);
      expect(vault.data['refresh'], 'refresh2');
      api.count++;
      expect(await reopened.check(), 'demo@example.com');
      expect(api.count, 4);
      expect(await reopened.logout(), true);
      expect(api.valid, isNull);
      expect(await Session(api, vault).check(), isNull);
    },
  );
  test(
    'Transient outage preserves token and expired refresh clears it',
    () async {
      await Session(api, vault).login('login', {});
      api.offline = true;
      final next = Session(api, vault);
      await expectLater(next.check(), throwsA(isA<Problem>()));
      expect(vault.data['refresh'], 'refresh1');
      api.offline = false;
      api.valid = null;
      expect(await next.check(), isNull);
      expect(vault.data, isEmpty);
    },
  );
  Future<void> start(WidgetTester t) async {
    await t.pumpWidget(
      MaterialApp(
        home: AuthGate(
          session: Session(api, vault),
          home: (email, logout, session) => Scaffold(
            body: TextButton(onPressed: logout, child: Text(email)),
          ),
        ),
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

  Future<void> fill(WidgetTester t, String key, String text) async {
    final f = find.byKey(ValueKey(key));
    await t.ensureVisible(f);
    await t.enterText(f, text);
    await t.pump();
  }

  testWidgets('Onboarding, login, cold restart and sign out', (t) async {
    await start(t);
    await tap(t, find.text('Already a member? Sign in'));
    await tap(t, find.byTooltip('View introduction'));
    await tap(t, find.text('Skip'));
    await fill(t, 'email', 'demo@example.com');
    await fill(t, 'password', 'sample password');
    await tap(t, find.text('Sign in'));
    expect(find.text('demo@example.com'), findsOneWidget);
    await t.pumpWidget(const SizedBox.shrink());
    await start(t);
    expect(api.count, 2);
    await tap(t, find.text('demo@example.com'));
    expect(find.text('Sign in'), findsOneWidget);
  });
  testWidgets('Registration goes to verification and submits six digits', (
    t,
  ) async {
    t.view.physicalSize = const Size(320, 568);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await start(t);
    await tap(t, find.text('Explore HBN'));
    await tap(t, find.text('Next'));
    await tap(t, find.text('Create account'));
    expect(find.byType(TextFormField), findsNWidgets(3));
    await tap(t, find.text('Continue'));
    expect(find.text('Enter your first name.'), findsOneWidget);
    await fill(t, 'firstName', 'Demo');
    await fill(t, 'lastName', 'Member');
    await fill(t, 'email', 'demo@example.com');
    await tap(t, find.text('Continue'));
    expect(find.byType(TextFormField), findsNWidgets(3));
    await fill(t, 'phone', '+919876543210');
    await fill(t, 'postalCode', '110001');
    await tap(t, find.byTooltip('Previous step'));
    expect(find.text('Demo'), findsOneWidget);
    await tap(t, find.text('Continue'));
    expect(find.text('110001'), findsOneWidget);
    await tap(t, find.text('Continue'));
    expect(find.byType(TextFormField), findsNWidgets(3));
    await fill(t, 'addressLine1', 'Sample street');
    await fill(t, 'city', 'Delhi');
    await fill(t, 'state', 'Delhi');
    await tap(t, find.text('Continue'));
    expect(api.paths, isEmpty);
    expect(find.byType(TextFormField), findsNWidgets(2));
    await fill(t, 'password', 'SamplePassword1!');
    await fill(t, 'confirm', 'SamplePassword1!');
    await tap(t, find.byType(FilledButton));
    expect(api.paths, isEmpty);
    expect(find.text('Accept the terms to continue.'), findsOneWidget);
    await tap(t, find.byType(Checkbox));
    await tap(t, find.byType(FilledButton));
    expect(api.paths, contains('auth/register'));
    await fill(t, 'code', '012345');
    await tap(t, find.text('Verify and sign in'));
    expect(api.paths, contains('auth/verify-email'));
    expect(find.text('demo@example.com'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
  });
  testWidgets('Recovery validates confirmation and returns to sign in', (
    t,
  ) async {
    vault.data['intro'] = 'yes';
    await start(t);
    await tap(t, find.text('Forgot password?'));
    await fill(t, 'email', 'demo@example.com');
    await tap(t, find.text('Send reset code'));
    await fill(t, 'code', '012345');
    await fill(t, 'password', 'SamplePassword1!');
    await fill(t, 'confirm', 'SamplePassword2!');
    await tap(t, find.text('Update password'));
    expect(find.text('Passwords do not match.'), findsOneWidget);
    await fill(t, 'confirm', 'SamplePassword1!');
    await tap(t, find.text('Update password'));
    expect(api.paths, ['auth/password/forgot', 'auth/password/reset']);
    expect(find.text('Sign in'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
  });
}
