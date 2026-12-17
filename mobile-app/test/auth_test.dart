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
    if ([
      'auth/verify-email',
      'auth/verify-email/resend',
      'auth/password/reset',
    ].contains(path)) {
      expect(body?['email'], 'demo@example.com');
    }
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
  testWidgets(
    'Sign-in shows errors and keeps recovery and verification accessible',
    (t) async {
      vault.data['intro'] = 'yes';
      await start(t);
      expect(find.text('Email address'), findsOneWidget);
      expect(find.text('Password'), findsOneWidget);
      await tap(t, find.text('Sign in'));
      expect(find.text('Enter your email address.'), findsOneWidget);
      expect(find.text('Enter your password.'), findsOneWidget);
      expect(api.paths, isEmpty);
      await fill(t, 'email', 'broken');
      await tap(t, find.text('Sign in'));
      expect(find.text('Use a valid email address.'), findsOneWidget);
      await fill(t, 'email', 'demo@example.com');
      await fill(t, 'password', 'sample password');
      await tap(t, find.byTooltip('Show password'));
      expect(find.byTooltip('Hide password'), findsOneWidget);
      await tap(t, find.byTooltip('Hide password'));
      api.offline = true;
      await tap(t, find.text('Sign in'));
      expect(find.text('Offline'), findsOneWidget);
      expect(api.paths, ['auth/login']);
      expect(find.text('Verify email'), findsNothing);
      await tap(t, find.text('Create account'));
      await tap(t, find.text('I have a verification code'));
      expect(find.text('Verify and sign in'), findsOneWidget);
      expect(find.text('demo@example.com'), findsOneWidget);
      await tap(t, find.text('Back to sign in'));
      await tap(t, find.text('Create account'));
      expect(find.text('Your details'), findsOneWidget);
    },
  );

  testWidgets(
    'Sign-in stays usable with a keyboard, dark mode and large text',
    (t) async {
      vault.data['intro'] = 'yes';
      t.view.physicalSize = const Size(320, 568);
      t.view.devicePixelRatio = 1;
      addTearDown(t.view.reset);
      t.platformDispatcher.platformBrightnessTestValue = Brightness.dark;
      t.platformDispatcher.textScaleFactorTestValue = 2;
      addTearDown(t.platformDispatcher.clearPlatformBrightnessTestValue);
      addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
      await start(t);
      expect(
        Theme.of(t.element(find.byType(FilledButton))).brightness,
        Brightness.dark,
      );
      await fill(t, 'email', 'demo@example.com');
      t.view.viewInsets = const FakeViewPadding(bottom: 240);
      await t.pumpAndSettle();
      await t.testTextInput.receiveAction(TextInputAction.next);
      await t.pumpAndSettle();
      final password = find.descendant(
        of: find.byKey(const ValueKey('password')),
        matching: find.byType(EditableText),
      );
      expect(t.widget<EditableText>(password).focusNode.hasFocus, isTrue);
      expect(t.widget<EditableText>(password).obscureText, isTrue);
      await fill(t, 'password', 'sample password');
      await t.testTextInput.receiveAction(TextInputAction.done);
      await t.pumpAndSettle();
      expect(api.paths.where((p) => p == 'auth/login'), hasLength(1));
      expect(find.text('demo@example.com'), findsOneWidget);
      expect(t.takeException(), isNull);
    },
  );
  testWidgets(
    'Verification shortcut accepts pasted digits and respects resend cooldown',
    (t) async {
      vault.data['intro'] = 'yes';
      await start(t);
      expect(find.text('Verify email'), findsNothing);
      await tap(t, find.text('Create account'));
      await tap(t, find.text('I have a verification code'));
      expect(
        find.text('Enter the email address that received the code.'),
        findsOneWidget,
      );
      await fill(t, 'email', 'demo@example.com');
      await tap(t, find.text('I have a verification code'));
      expect(find.byType(TextFormField), findsOneWidget);
      expect(find.byKey(const ValueKey('email')), findsNothing);
      await tap(t, find.text('Resend code'));
      expect(api.paths, ['auth/verify-email/resend']);
      expect(find.text('Resend in 45s'), findsOneWidget);
      await fill(t, 'code', '12');
      await tap(t, find.text('Verify and sign in'));
      expect(find.text('The code must contain six digits.'), findsOneWidget);
      await t.pump(const Duration(seconds: 46));
      expect(find.text('Resend code'), findsOneWidget);
      await fill(t, 'code', '01 23-45');
      expect(find.text('012345'), findsOneWidget);
      await tap(t, find.text('Verify and sign in'));
      expect(api.paths, contains('auth/verify-email'));
      expect(find.text('demo@example.com'), findsOneWidget);
    },
  );

  testWidgets('Session failure keeps the saved login available for retry', (
    t,
  ) async {
    vault.data['refresh'] = 'refresh0';
    api.valid = 'refresh0';
    api.offline = true;
    await start(t);
    expect(find.text('Session check paused'), findsOneWidget);
    expect(find.text('Offline'), findsOneWidget);
    expect(vault.data['refresh'], 'refresh0');
    api.offline = false;
    await tap(t, find.text('Retry'));
    expect(find.text('demo@example.com'), findsOneWidget);
    expect(vault.data['refresh'], 'refresh1');
  });

  for (final size in [const Size(320, 568), const Size(740, 360)]) {
    testWidgets('Dark account forms with 200% text at $size', (t) async {
      vault.data['intro'] = 'yes';
      t.view.physicalSize = size;
      t.view.devicePixelRatio = 1;
      addTearDown(t.view.reset);
      t.platformDispatcher.platformBrightnessTestValue = Brightness.dark;
      t.platformDispatcher.textScaleFactorTestValue = 2;
      addTearDown(t.platformDispatcher.clearPlatformBrightnessTestValue);
      addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
      await start(t);
      await tap(t, find.text('Forgot password?'));
      await fill(t, 'email', 'demo@example.com');
      await tap(t, find.text('I have a reset code'));
      expect(find.text('Reset code'), findsOneWidget);
      expect(
        Theme.of(t.element(find.byType(FilledButton))).brightness,
        Brightness.dark,
      );
      await tap(t, find.text('Update password'));
      expect(find.text('Enter your reset code.'), findsOneWidget);
      await tap(t, find.text('Back to sign in'));
      await tap(t, find.text('Create account'));
      expect(find.text('1 of 4'), findsOneWidget);
      await tap(t, find.text('I have a verification code'));
      expect(find.text('Verify your email'), findsOneWidget);
      await tap(t, find.text('Back to sign in'));
      expect(find.text('Welcome back'), findsOneWidget);
      expect(t.takeException(), isNull);
    });
  }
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
    expect(find.byType(TextFormField), findsOneWidget);
    expect(find.byKey(const ValueKey('email')), findsNothing);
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
    expect(find.byKey(const ValueKey('email')), findsNothing);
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
