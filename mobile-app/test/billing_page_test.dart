import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/auth/session.dart';
import 'package:members/core/theme/app_theme.dart';
import 'package:members/profile/billing_page.dart';

class _Memory extends Vault {
  String? value;
  @override
  Future<String?> read(String key) async => value;
  @override
  Future<void> save(String key, String? next) async => value = next;
}

class _BillingApi extends Api {
  bool checkoutAvailable = false;
  bool premium = false;
  List<Json> payments = [];

  @override
  Future<Json> call(String path, {Json? body, String? bearer}) async {
    if (path == 'auth/login') {
      return {'accessToken': 'access', 'refreshToken': 'refresh'};
    }
    if (path == 'membership/me') {
      return {
        'tier': premium ? 'premium' : 'free',
        'subscriptionStatus': premium ? 'active' : 'none',
        'currentPeriodEnd': premium ? '2099-01-01T00:00:00.000Z' : null,
      };
    }
    if (path == 'commerce/payments') {
      return {'items': payments, 'nextCursor': null};
    }
    if (path == 'commerce/catalog') {
      return {
        'revision': 1,
        'checkoutAvailable': checkoutAvailable,
        'taxPercent': 18,
        'refundDays': 7,
        'annualDiscountPercent': 20,
        'entitlements': ['chat.send', 'directory.advanced_filters'],
        'plans': <Json>[
          {
            'interval': 'monthly',
            'subtotalMinor': 50000,
            'taxMinor': 9000,
            'totalMinor': 59000,
          },
          {
            'interval': 'annual',
            'subtotalMinor': 480000,
            'taxMinor': 86400,
            'totalMinor': 566400,
          },
        ],
      };
    }
    return {};
  }
}

void main() {
  late _BillingApi api;
  late Session session;
  setUp(() async {
    api = _BillingApi();
    session = Session(api, _Memory());
    await session.login('login', {});
  });

  testWidgets('Free member sees real plan totals and disabled checkout', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.dark, home: BillingPage(session)),
    );
    await tester.pumpAndSettle();
    expect(find.text('Your free membership'), findsOneWidget);
    expect(find.text('Premium · Monthly'), findsOneWidget);
    expect(find.text('Premium · Annual'), findsOneWidget);
    expect(find.textContaining('₹590.00'), findsWidgets);
    expect(find.text('Checkout opening soon'), findsNWidgets(2));
    expect(tester.takeException(), isNull);
  });

  testWidgets('Premium badge is server-derived and plan review shows tax', (
    tester,
  ) async {
    api.premium = true;
    api.checkoutAvailable = true;
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: BillingPage(session)),
    );
    await tester.pumpAndSettle();
    expect(find.text('Premium member'), findsOneWidget);
    await tester.ensureVisible(find.text('Review monthly plan'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Review monthly plan'));
    await tester.pumpAndSettle();
    expect(find.text('Review your monthly membership'), findsOneWidget);
    expect(find.text('Tax (18%)'), findsOneWidget);
    expect(find.text('Total to pay'), findsOneWidget);
    expect(find.text('Prepare secure order'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('confirmed payments offer the authenticated PDF receipt', (
    tester,
  ) async {
    api.payments = [
      {
        'id': '507f1f77bcf86cd799439011',
        'interval': 'monthly',
        'status': 'paid',
        'totalMinor': 59000,
        'creditAppliedMinor': 0,
        'receiptNumber': 'HBN-507F1F77BCF86CD799439011',
      },
    ];
    await tester.pumpWidget(
      MaterialApp(theme: HbnTheme.light, home: BillingPage(session)),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Save or share receipt'), 200);
    expect(find.text('Save or share receipt'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
