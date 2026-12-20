import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/session.dart';
import 'package:members/core/member_widgets.dart';
import 'package:members/profile/referrals_page.dart';

class ReferralSession extends Session {
  ReferralSession() : super(Api(), Vault());
  Future<Json> Function() reply = () async => {
    'referralCode': '0123456789abcdef0123',
    'verifiedRegistrations': 0,
    'rewards': {'available': true, 'status': 'active', 'availableMinor': 0, 'pendingCredits': 0},
  };
  final paths = <String>[];
  @override
  Future<Json> get(String path) {
    paths.add(path);
    return reply();
  }
}

void main() {
  testWidgets(
    'loads referrals, handles failure and retries without fake counts',
    (tester) async {
      final session = ReferralSession();
      final pending = Completer<Json>();
      session.reply = () => pending.future;
      await tester.pumpWidget(MaterialApp(home: ReferralsPage(session)));
      expect(find.byType(Skeleton), findsOneWidget);
      expect(find.text('0'), findsNothing);
      pending.completeError(const Problem('Offline'));
      await tester.pumpAndSettle();
      expect(find.text('Could not load your referrals'), findsOneWidget);
      session.reply = () async => {
        'referralCode': '0123456789abcdef0123',
        'verifiedRegistrations': 7,
      };
      await tester.tap(find.text('Retry'));
      await tester.pumpAndSettle();
      expect(find.text('7'), findsOneWidget);
      expect(session.paths, ['referrals/me', 'referrals/me']);
      expect(
        find.text(
          'https://members.hindubusinessnetwork.in/register?ref=0123456789abcdef0123',
        ),
        findsOneWidget,
      );
    },
  );

  testWidgets(
    'narrow large-text dark layout remains scrollable with credits',
    (tester) async {
      tester.view.physicalSize = const Size(320, 568);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData.dark(),
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(
              context,
            ).copyWith(textScaler: TextScaler.linear(2)),
            child: child!,
          ),
          home: ReferralsPage(ReferralSession()),
        ),
      );
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.text('Direct referral credits'),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('Direct referral credits'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('invalid response shows retry instead of sharing invalid links', (
    tester,
  ) async {
    final session = ReferralSession()
      ..reply = () async => {'referralCode': 'bad', 'verifiedRegistrations': 1};
    await tester.pumpWidget(MaterialApp(home: ReferralsPage(session)));
    await tester.pumpAndSettle();
    expect(find.text('Retry'), findsOneWidget);
    expect(find.text('Copy referral link'), findsNothing);
  });
}
