import 'dart:async';
import 'dart:math';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:razorpay_flutter/razorpay_flutter.dart';
import 'package:share_plus/share_plus.dart';

import '../auth/session.dart';
import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';

enum BillingStage { plans, review, result }

class BillingPage extends StatefulWidget {
  const BillingPage(this.session, {super.key});
  final Session session;

  @override
  State<BillingPage> createState() => _BillingPageState();
}

class _BillingPageState extends State<BillingPage> {
  final gateway = Razorpay();
  Json? catalog;
  Json? membership;
  List<Json>? payments;
  Json? activeOrder;
  Json? preparedOrder;
  Json? resultOrder;
  String? requestKey;
  String? requestInterval;
  String? error;
  String? resultMessage;
  String resultKind = 'pending';
  String selectedInterval = 'annual';
  BillingStage stage = BillingStage.plans;
  bool loading = true;
  bool busy = false;

  @override
  void initState() {
    super.initState();
    gateway.on(Razorpay.EVENT_PAYMENT_SUCCESS, success);
    gateway.on(Razorpay.EVENT_PAYMENT_ERROR, failed);
    unawaited(load());
  }

  @override
  void dispose() {
    gateway.clear();
    super.dispose();
  }

  String money(num minor) => '₹${(minor / 100).toStringAsFixed(2)}';
  num amount(Json row, String key) => row[key] is num ? row[key] as num : 0;

  String newRequestKey() {
    final random = Random.secure();
    return List.generate(
      16,
      (_) => random.nextInt(256).toRadixString(16).padLeft(2, '0'),
    ).join();
  }

  Future<void> load() async {
    if (!mounted) return;
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final response = await Future.wait([
        widget.session.get('commerce/catalog'),
        widget.session.get('membership/me'),
        widget.session.get('commerce/payments'),
      ]);
      if (mounted) {
        setState(() {
          catalog = response[0];
          membership = response[1];
          payments = (response[2]['items'] as List).cast<Json>();
        });
      }
    } on Problem catch (problem) {
      if (mounted) setState(() => error = problem.message);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> shareReceipt(Json order) async {
    final id = order['id'] as String?;
    final number = order['receiptNumber'] as String?;
    if (id == null || number == null) return;
    setState(() => busy = true);
    try {
      final bytes = await widget.session.bytes('commerce/payments/$id/receipt');
      if (!mounted) return;
      final box = context.findRenderObject() as RenderBox?;
      await SharePlus.instance.share(
        ShareParams(
          files: [
            XFile.fromData(
              bytes,
              mimeType: 'application/pdf',
              name: '$number.pdf',
            ),
          ],
          fileNameOverrides: ['$number.pdf'],
          sharePositionOrigin: box == null
              ? null
              : box.localToGlobal(Offset.zero) & box.size,
        ),
      );
    } on Problem catch (problem) {
      if (mounted) setState(() => error = problem.message);
    } on Object {
      if (mounted) {
        setState(() => error = 'Could not open the share options. Try again.');
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  void showResult(String kind, String message, Json? order) {
    if (!mounted) return;
    setState(() {
      stage = BillingStage.result;
      resultKind = kind;
      resultMessage = message;
      resultOrder = order;
      activeOrder = null;
      preparedOrder = null;
      busy = false;
    });
    if (kind == 'success' ||
        (kind == 'failed' && order?['status'] == 'failed')) {
      requestKey = null;
      requestInterval = null;
    }
    unawaited(load());
  }

  Json? get selectedPlan {
    final rows = catalog?['plans'];
    if (rows is! List) return null;
    for (final row in rows) {
      if (row is Json && row['interval'] == selectedInterval) return row;
    }
    return null;
  }

  Future<void> begin() async {
    final details = catalog;
    if (busy || details?['checkoutAvailable'] != true) return;
    setState(() {
      busy = true;
      error = null;
    });
    if (requestInterval != selectedInterval) {
      requestInterval = selectedInterval;
      requestKey = newRequestKey();
    }
    try {
      final order = await widget.session.post('commerce/checkout', {
        'interval': selectedInterval,
        'requestKey': requestKey,
        'settingsRevision': details!['revision'],
      });
      if (order['status'] == 'pending') {
        if (mounted) {
          setState(() {
            preparedOrder = order;
            busy = false;
          });
        }
      } else {
        showResult(
          order['status'] == 'failed' ? 'failed' : 'pending',
          order['status'] == 'failed'
              ? 'Checkout could not be prepared. Review your plan and try again.'
              : 'Your checkout is being prepared. Check this order before trying again.',
          order,
        );
      }
    } on Problem catch (problem) {
      if (mounted) {
        setState(() {
          busy = false;
          error = problem.message;
        });
      }
    }
  }

  void openCheckout(Json order) {
    if (order['publicKey'] is! String || order['providerOrderId'] is! String) {
      showResult(
        'pending',
        'Secure checkout could not open. Check this order before trying again.',
        order,
      );
      return;
    }
    activeOrder = order;
    try {
      gateway.open({
        'key': order['publicKey'],
        'order_id': order['providerOrderId'],
        'amount': order['totalMinor'],
        'currency': 'INR',
        'name': 'Hindu Business Network',
        'description': 'HBN Premium · ${order['interval']}',
      });
    } on Object {
      showResult(
        'pending',
        'Secure checkout could not open. Check this order before trying again.',
        order,
      );
    }
  }

  void success(PaymentSuccessResponse response) => unawaited(confirm(response));

  Future<void> confirm(PaymentSuccessResponse response) async {
    final order = activeOrder;
    if (order == null ||
        response.orderId != order['providerOrderId'] ||
        response.paymentId == null ||
        response.signature == null) {
      showResult(
        'pending',
        'Checkout details did not match. Check payment status before retrying.',
        order,
      );
      return;
    }
    try {
      final result = await widget.session.post(
        'commerce/payments/${order['id']}/confirm',
        {'paymentId': response.paymentId, 'signature': response.signature},
      );
      showResult(
        result['status'] == 'paid' ? 'success' : 'pending',
        result['status'] == 'paid'
            ? 'Your Premium membership is active. Your payment record is ready.'
            : 'Payment is processing. Check its status shortly.',
        result,
      );
    } on Problem {
      showResult(
        'pending',
        'We could not confirm the result yet. Check payment status before trying again.',
        order,
      );
    }
  }

  void failed(PaymentFailureResponse response) {
    showResult(
      'failed',
      'Checkout reported a failure. Check the order status before starting another payment.',
      activeOrder,
    );
  }

  Future<void> sync(Json order) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      final updated = await widget.session.post(
        'commerce/payments/${order['id']}/sync',
        {},
      );
      showResult(
        updated['status'] == 'paid'
            ? 'success'
            : updated['status'] == 'failed'
            ? 'failed'
            : 'pending',
        updated['status'] == 'paid'
            ? 'Your Premium membership is active. Your payment record is ready.'
            : updated['status'] == 'failed'
            ? 'This payment did not complete. Review a plan to try again.'
            : 'The payment is still being checked. No paid access is granted until confirmation.',
        updated,
      );
    } on Problem catch (problem) {
      if (mounted) {
        setState(() {
          busy = false;
          error = problem.message;
        });
      }
    }
  }

  Future<void> requestRefund(Json order) async {
    final controller = TextEditingController();
    final agreed = await showCupertinoDialog<bool>(
      context: context,
      builder: (dialogContext) => CupertinoAlertDialog(
        title: const Text('Request a refund'),
        content: Material(
          child: TextField(
            controller: controller,
            maxLength: 500,
            decoration: const InputDecoration(
              labelText: 'Reason',
              hintText: 'Tell us why you are requesting a refund',
            ),
          ),
        ),
        actions: [
          CupertinoDialogAction(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          CupertinoDialogAction(
            isDefaultAction: true,
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Send request'),
          ),
        ],
      ),
    );
    final reason = controller.text.trim();
    controller.dispose();
    if (agreed != true || !mounted) return;
    if (reason.length < 5) {
      setState(
        () => error = 'Enter at least five characters for your refund reason.',
      );
      return;
    }
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await widget.session.post('commerce/payments/${order['id']}/refund', {
        'reason': reason,
      });
      await load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Refund request sent. Track its status here.'),
          ),
        );
      }
    } on Problem catch (problem) {
      if (mounted) setState(() => error = problem.message);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget priceRow(String label, num value, {bool strong = false}) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 5),
    child: Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: strong ? Theme.of(context).textTheme.titleMedium : null,
          ),
        ),
        Text(
          money(value),
          style: strong
              ? Theme.of(
                  context,
                ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800)
              : null,
        ),
      ],
    ),
  );

  Widget priceDetails(Json plan, {num credit = 0}) => Column(
    children: [
      priceRow('Plan price before tax', amount(plan, 'subtotalMinor') + credit),
      if (credit > 0) priceRow('Referral credit', -credit),
      priceRow(
        'Tax (${plan['taxPercent'] ?? catalog?['taxPercent'] ?? 0}%)',
        amount(plan, 'taxMinor'),
      ),
      const Divider(height: 22),
      priceRow('Total to pay', amount(plan, 'totalMinor'), strong: true),
    ],
  );

  Widget plansView() {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final rows = (catalog?['plans'] as List? ?? []).cast<Json>();
    final monthly = rows
        .where((row) => row['interval'] == 'monthly')
        .firstOrNull;
    final annual = rows.where((row) => row['interval'] == 'annual').firstOrNull;
    final saving = monthly == null || annual == null
        ? 0
        : amount(monthly, 'subtotalMinor') * 12 -
              amount(annual, 'subtotalMinor');
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        GroupSurface(
          padding: const EdgeInsets.all(HbnTheme.space24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                CupertinoIcons.star_circle_fill,
                color: colors.primary,
                size: 32,
              ),
              const SizedBox(height: 12),
              Text(
                membership?['tier'] == 'premium'
                    ? 'Premium member'
                    : 'Your free membership',
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                membership?['tier'] == 'premium'
                    ? 'Your Premium badge and benefits are active.'
                    : 'Your business profile and community access are ready.',
                style: theme.textTheme.bodyMedium,
              ),
              if (membership?['tier'] == 'premium' &&
                  membership?['currentPeriodEnd'] is String) ...[
                const SizedBox(height: 10),
                Text(
                  'Current period ends ${membership!['currentPeriodEnd'].toString().split('T').first}',
                  style: theme.textTheme.labelLarge,
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: HbnTheme.space24),
        Text(
          'Choose your plan',
          style: theme.textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          'Prices before tax. Your total is shown before payment.',
          style: theme.textTheme.bodyMedium?.copyWith(
            color: colors.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: HbnTheme.space16),
        GroupSurface(
          padding: const EdgeInsets.all(HbnTheme.space24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Free',
                style: theme.textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                '₹0 · Your current account includes a basic business profile and community access.',
                style: theme.textTheme.bodyMedium,
              ),
            ],
          ),
        ),
        const SizedBox(height: HbnTheme.space12),
        for (final plan in rows)
          Padding(
            padding: const EdgeInsets.only(bottom: HbnTheme.space12),
            child: GroupSurface(
              padding: const EdgeInsets.all(HbnTheme.space24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          plan['interval'] == 'annual'
                              ? 'Premium · Annual'
                              : 'Premium · Monthly',
                          style: theme.textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      if (plan['interval'] == 'annual')
                        Chip(
                          label: const Text('Best value'),
                          backgroundColor: colors.primaryContainer,
                        ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    money(amount(plan, 'subtotalMinor')),
                    style: theme.textTheme.headlineMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: colors.primary,
                    ),
                  ),
                  Text(
                    'before tax · ${money(amount(plan, 'totalMinor'))} including tax',
                    style: theme.textTheme.bodyMedium,
                  ),
                  if (plan['interval'] == 'annual' && saving > 0)
                    Padding(
                      padding: const EdgeInsets.only(top: 5),
                      child: Text(
                        'Save ${money(saving)} before tax',
                        style: theme.textTheme.labelLarge?.copyWith(
                          color: colors.primary,
                        ),
                      ),
                    ),
                  const SizedBox(height: HbnTheme.space16),
                  for (final feature
                      in (catalog?['entitlements'] as List? ?? []))
                    Padding(
                      padding: const EdgeInsets.only(bottom: 7),
                      child: Row(
                        children: [
                          Icon(
                            CupertinoIcons.checkmark_circle_fill,
                            size: 17,
                            color: colors.primary,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(featureLabel(feature.toString())),
                          ),
                        ],
                      ),
                    ),
                  Row(
                    children: [
                      Icon(
                        CupertinoIcons.star_circle_fill,
                        size: 17,
                        color: colors.primary,
                      ),
                      const SizedBox(width: 8),
                      const Expanded(
                        child: Text('Premium member badge while active'),
                      ),
                    ],
                  ),
                  const SizedBox(height: HbnTheme.space16),
                  FilledButton(
                    onPressed: catalog?['checkoutAvailable'] == true && !busy
                        ? () => setState(() {
                            selectedInterval = plan['interval'] as String;
                            preparedOrder = null;
                            stage = BillingStage.review;
                          })
                        : null,
                    child: Text(
                      catalog?['checkoutAvailable'] == true
                          ? 'Review ${plan['interval']} plan'
                          : 'Checkout opening soon',
                    ),
                  ),
                ],
              ),
            ),
          ),
        if (catalog?['checkoutAvailable'] != true)
          MemberStatus(
            'Paid checkout is not available yet',
            icon: CupertinoIcons.clock,
            detail:
                'Your free membership remains active. You can review the plans now.',
          ),
        const SizedBox(height: HbnTheme.space12),
        Text(
          'One-time payment. No automatic renewal. Refund requests are available for ${catalog?['refundDays'] ?? 7} days after confirmation.',
          style: theme.textTheme.bodySmall,
        ),
      ],
    );
  }

  String featureLabel(String key) => switch (key) {
    'chat.send' => 'Direct messaging',
    'directory.advanced_filters' => 'Advanced directory filters',
    'contact.view.premium' => 'Premium contact access',
    _ => key,
  };

  Widget reviewView(Json plan) => GroupSurface(
    padding: const EdgeInsets.all(HbnTheme.space24),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Icon(
          CupertinoIcons.lock_shield_fill,
          size: 34,
          color: Theme.of(context).colorScheme.primary,
        ),
        const SizedBox(height: HbnTheme.space12),
        Text(
          'Review your ${selectedInterval == 'annual' ? 'annual' : 'monthly'} membership',
          style: Theme.of(
            context,
          ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: HbnTheme.space16),
        priceDetails(
          preparedOrder ?? plan,
          credit: preparedOrder == null
              ? 0
              : amount(preparedOrder!, 'creditAppliedMinor'),
        ),
        const SizedBox(height: HbnTheme.space16),
        Text(
          'One-time payment. No automatic renewal. Request a refund within ${preparedOrder?['refundDays'] ?? catalog?['refundDays'] ?? 7} days of confirmation. ${preparedOrder == null ? 'Prepare an order to see any eligible renewal credit.' : 'This is your exact order total, including any referral credit.'}',
          style: Theme.of(context).textTheme.bodyMedium,
        ),
        const SizedBox(height: HbnTheme.space12),
        Text(
          'Premium access begins only after the backend confirms a captured payment. Business verification needs separate staff review.',
          style: Theme.of(context).textTheme.bodySmall,
        ),
        const SizedBox(height: HbnTheme.space24),
        FilledButton(
          onPressed: busy
              ? null
              : preparedOrder == null
              ? begin
              : () => openCheckout(preparedOrder!),
          child: busy
              ? const SizedBox.square(
                  dimension: 22,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Text(
                  preparedOrder == null
                      ? 'Prepare secure order'
                      : 'Pay with Razorpay',
                ),
        ),
        const SizedBox(height: HbnTheme.space8),
        TextButton(
          onPressed: busy
              ? null
              : () => setState(() {
                  stage = BillingStage.plans;
                  preparedOrder = null;
                }),
          child: const Text('Back to plans'),
        ),
      ],
    ),
  );

  Widget resultView() {
    final success = resultKind == 'success';
    final pending = resultKind == 'pending';
    final colors = Theme.of(context).colorScheme;
    return GroupSurface(
      padding: const EdgeInsets.all(HbnTheme.space24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Icon(
            success
                ? CupertinoIcons.checkmark_seal_fill
                : pending
                ? CupertinoIcons.clock_fill
                : CupertinoIcons.exclamationmark_circle_fill,
            color: success
                ? colors.primary
                : pending
                ? colors.tertiary
                : colors.error,
            size: 52,
          ),
          const SizedBox(height: HbnTheme.space16),
          Text(
            success
                ? 'Welcome to Premium'
                : pending
                ? 'Payment status pending'
                : 'Checkout did not complete',
            style: Theme.of(
              context,
            ).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: HbnTheme.space8),
          Text(
            resultMessage ?? '',
            style: Theme.of(context).textTheme.bodyLarge,
          ),
          if (resultOrder != null) ...[
            const SizedBox(height: HbnTheme.space24),
            priceDetails(
              resultOrder!,
              credit: amount(resultOrder!, 'creditAppliedMinor'),
            ),
            if (resultOrder!['receiptNumber'] is String)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: SelectableText(
                  'Payment record ${resultOrder!['receiptNumber']}',
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
          ],
          const SizedBox(height: HbnTheme.space24),
          if (resultOrder?['status'] == 'pending')
            FilledButton(
              onPressed: busy ? null : () => sync(resultOrder!),
              child: busy
                  ? const SizedBox.square(
                      dimension: 22,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Text('Check payment status'),
            ),
          const SizedBox(height: HbnTheme.space8),
          OutlinedButton(
            onPressed: busy
                ? null
                : () => setState(() => stage = BillingStage.plans),
            child: Text(
              success ? 'View membership and payments' : 'Back to plans',
            ),
          ),
        ],
      ),
    );
  }

  Widget historyView() {
    final rows = payments;
    if (rows == null) return const Skeleton(LoadingShape.details);
    if (rows.isEmpty) {
      return const MemberStatus(
        'No payments yet',
        icon: CupertinoIcons.creditcard,
        detail: 'Your free membership remains available.',
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final order in rows)
          Padding(
            padding: const EdgeInsets.only(bottom: HbnTheme.space12),
            child: GroupSurface(
              padding: const EdgeInsets.all(HbnTheme.space16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          order['interval'] == 'annual'
                              ? 'Annual Premium'
                              : 'Monthly Premium',
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                      ),
                      Text(money(amount(order, 'totalMinor'))),
                    ],
                  ),
                  const SizedBox(height: 5),
                  Text(
                    order['status'].toString().replaceAll('_', ' '),
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  if (order['receiptNumber'] is String)
                    SelectableText(
                      order['receiptNumber'] as String,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  if (order['receiptNumber'] is String)
                    TextButton.icon(
                      onPressed: busy ? null : () => shareReceipt(order),
                      icon: const Icon(CupertinoIcons.arrow_down_doc),
                      label: const Text('Save or share receipt'),
                    ),
                  if (amount(order, 'creditAppliedMinor') > 0)
                    Text(
                      '${money(amount(order, 'creditAppliedMinor'))} referral credit applied',
                    ),
                  if (order['status'] == 'pending')
                    Wrap(
                      spacing: 8,
                      children: [
                        TextButton(
                          onPressed: busy ? null : () => sync(order),
                          child: const Text('Check status'),
                        ),
                        TextButton(
                          onPressed:
                              busy || catalog?['checkoutAvailable'] != true
                              ? null
                              : () {
                                  setState(() => busy = true);
                                  openCheckout(order);
                                },
                          child: const Text('Resume checkout'),
                        ),
                      ],
                    ),
                  if (order['status'] == 'paid')
                    TextButton(
                      onPressed: busy ? null : () => requestRefund(order),
                      child: const Text('Request refund'),
                    ),
                ],
              ),
            ),
          ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final gutter = HbnTheme.gutter(width);
    final plan = selectedPlan;
    return Scaffold(
      appBar: AppBar(title: const Text('Membership')),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 680),
            child: RefreshIndicator.adaptive(
              onRefresh: load,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: EdgeInsets.fromLTRB(gutter, 10, gutter, 32),
                children: [
                  if (error != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: HbnTheme.space16),
                      child: MemberStatus(
                        error!,
                        icon: CupertinoIcons.exclamationmark_circle,
                        retry: load,
                      ),
                    ),
                  if (loading && catalog == null)
                    const Skeleton(LoadingShape.details)
                  else if (catalog != null) ...[
                    if (stage == BillingStage.plans)
                      plansView()
                    else if (stage == BillingStage.review && plan != null)
                      reviewView(plan)
                    else
                      resultView(),
                    if (stage == BillingStage.plans) ...[
                      const SizedBox(height: HbnTheme.space32),
                      Text(
                        'Payments & records',
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: HbnTheme.space12),
                      historyView(),
                    ],
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
