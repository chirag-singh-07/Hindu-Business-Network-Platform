import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:members/profile/profile_share.dart';
import 'package:qr_flutter/qr_flutter.dart';

void main() {
  testWidgets('Business share sheet encodes the public profile URL', (
    tester,
  ) async {
    const id = '507f1f77bcf86cd799439011';
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => TextButton(
              onPressed: () => showBusinessShare(
                context,
                businessId: id,
                businessName: 'Sample Studio',
              ),
              child: const Text('Share'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Share'));
    await tester.pumpAndSettle();
    expect(find.byType(QrImageView), findsOneWidget);
    expect(
      find.text('https://hindubusinessnetwork.in/businesses/$id'),
      findsOneWidget,
    );
    expect(find.text('Sample Studio'), findsOneWidget);
  });
}
