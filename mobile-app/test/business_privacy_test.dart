import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:members/auth/session.dart';
import 'package:members/profile/profile_api.dart';
import 'package:members/profile/profile_editor.dart';
import 'auth_test.dart' show Memory, Server;
import 'profile_test.dart' show company;

void main() {
  testWidgets('editing a public business preserves both audience choices',
      (tester) async {
    final session = Session(Server(), Memory())..userId = 'self';
    await session.login('login', {});
    Json? sent;
    final api = ProfileApi(session, () => MockClient((request) async {
      sent = jsonDecode(request.body) as Json;
      return http.Response(jsonEncode({'userId': 'self', ...sent!}), 200);
    }));
    await tester.pumpWidget(MaterialApp(home: ProfileEditor(
      api: api,
      kind: ProfileKind.business,
      initial: {...company, 'visibility': 'public', 'contactVisibility': 'public'},
    )));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextFormField).first, 'Studio Loom Updated');
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(sent?['businessName'], 'Studio Loom Updated');
    expect(sent?.containsKey('visibility'), isFalse);
    expect(sent?.containsKey('contactVisibility'), isFalse);
    expect(tester.takeException(), isNull);
  });
}
