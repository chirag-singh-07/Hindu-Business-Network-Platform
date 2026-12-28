import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/session.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/profile/education_page.dart';

class _Memory extends Vault {
  String? token;
  @override
  Future<String?> read(String key) async => token;
  @override
  Future<void> save(String key, String? value) async => token = value;
}

class _EducationApi extends Api {
  bool submitted = false;
  Json? lastBody;
  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async {
    if (path == 'auth/login') {
      return {'accessToken': 'access', 'refreshToken': 'refresh'};
    }
    if (path == 'education/progress') {
      return {'credits': 0, 'pending': submitted ? 1 : 0, 'approved': 0};
    }
    if (path == 'education/me') {
      return {
        'items': submitted
            ? <Json>[
                {
                  'title': 'Business leadership workshop',
                  'hours': 3,
                  'status': 'pending',
                  'reviewReason': null,
                },
              ]
            : <Json>[],
        'nextCursor': null,
      };
    }
    if (path == 'education' && body != null) {
      submitted = true;
      lastBody = body;
      return {'status': 'pending'};
    }
    return {};
  }
}

void main() {
  testWidgets('Course submission remains pending with zero credits', (
    tester,
  ) async {
    final api = _EducationApi();
    final session = Session(api, _Memory());
    await session.login('login', {});
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: EducationPage(session)),
    );
    await tester.pumpAndSettle();
    expect(find.text('0 approved credits'), findsOneWidget);
    await tester.enterText(
      find.widgetWithText(TextField, 'Course title'),
      'Business leadership workshop',
    );
    await tester.enterText(
      find.widgetWithText(TextField, 'Completed hours'),
      '3',
    );
    await tester.tap(find.text('Choose completion date'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OK'));
    await tester.pumpAndSettle();
    tester.testTextInput.hide();
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, -500));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Submit for review'));
    await tester.pumpAndSettle();
    expect(api.lastBody?['hours'], 3);
    expect(api.lastBody?['clientId'], matches(RegExp(r'^[a-f0-9]{32}$')));
    await tester.drag(find.byType(ListView), const Offset(0, 500));
    await tester.pumpAndSettle();
    expect(find.text('0 approved credits'), findsOneWidget);
    expect(find.text('1 awaiting review · 0 approved courses'), findsOneWidget);
  });
}
