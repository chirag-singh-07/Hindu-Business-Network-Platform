import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:razorpay_flutter/razorpay_flutter.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';

class BillingPage extends StatefulWidget {
  const BillingPage(this.session, {super.key});
  final Session session;
  @override State<BillingPage> createState() => _BillingPageState();
}
class _BillingPageState extends State<BillingPage> {
  final gateway = Razorpay();
  Json? catalog;
  List<Json>? payments;
  Json? activeOrder;
  String? requestKey;
  String? requestInterval;
  bool busy = false;
  String? error;
  @override void initState() {
    super.initState();
    gateway.on(Razorpay.EVENT_PAYMENT_SUCCESS, success);
    gateway.on(Razorpay.EVENT_PAYMENT_ERROR, failed);
    load();
  }
  @override void dispose() { gateway.clear(); super.dispose(); }
  String money(num minor) => '₹${(minor / 100).toStringAsFixed(2)}';
  Future<void> load() async {
    setState(() { error = null; catalog = null; payments = null; });
    try {
      final details = await widget.session.get('commerce/catalog');
      final history = await widget.session.get('commerce/payments');
      if (mounted) setState(() { catalog = details; payments = (history['items'] as List).cast<Json>(); });
    } on Problem catch (e) { if (mounted) setState(() => error = e.message); }
  }
  Future<void> begin(String interval) async {
    if (busy || catalog == null) return;
    setState(() { busy = true; error = null; });
    try {
      if (requestInterval != interval) {
        requestInterval = interval;
        requestKey = DateTime.now().microsecondsSinceEpoch.toRadixString(16).padLeft(16, '0');
      }
      final order = await widget.session.post('commerce/checkout', {
        'interval': interval,
        'requestKey': requestKey,
        'settingsRevision': catalog!['revision'],
      });
      if (order['status'] != 'pending') {
        if (order['status'] == 'failed') { requestKey = null; requestInterval = null; }
        throw const Problem('Checkout is not ready. Check your payment history.');
      }
      if (!mounted) return;
      final agreed = await showCupertinoDialog<bool>(context: context, builder: (ctx) => CupertinoAlertDialog(
        title: const Text('Confirm membership'),
        content: Text('${money((order['subtotalMinor'] as num) + (order['creditAppliedMinor'] as num? ?? 0))} before credit\n${money(order['creditAppliedMinor'] as num? ?? 0)} referral credit\n${money(order['taxMinor'] as num)} tax\n${money(order['totalMinor'] as num)} to pay\n${order['refundDays']} day refund request window'),
        actions: [CupertinoDialogAction(onPressed: () => Navigator.pop(ctx, false), child: const Text('Later')), CupertinoDialogAction(isDefaultAction: true, onPressed: () => Navigator.pop(ctx, true), child: const Text('Continue'))],
      ));
      if (agreed == true) {
        open(order);
      } else {
        setState(() => busy = false);
        await load();
      }
    } on Problem catch (e) { if (mounted) setState(() { busy = false; error = e.message; }); }
  }
  void open(Json order) {
    if (order['publicKey'] is! String || order['providerOrderId'] is! String) { setState(() { busy = false; error = 'Checkout configuration is unavailable.'; }); return; }
    activeOrder = order;
    gateway.open({'key': order['publicKey'], 'order_id': order['providerOrderId'], 'amount': order['totalMinor'], 'currency': 'INR', 'name': 'Hindu Business Network', 'description': 'HBN Premium · ${order['interval']}'});
  }
  void success(PaymentSuccessResponse response) { _confirm(response); }
  Future<void> _confirm(PaymentSuccessResponse response) async {
    final order = activeOrder;
    if (order == null || response.orderId != order['providerOrderId'] || response.paymentId == null || response.signature == null) {
      if (mounted) setState(() { busy = false; error = 'Checkout details did not match. Check payment status.'; });
      return;
    }
    try {
      final result = await widget.session.post('commerce/payments/${order['id']}/confirm', {'paymentId': response.paymentId, 'signature': response.signature});
      if (result['status'] == 'paid') { requestKey = null; requestInterval = null; }
      if (mounted) setState(() => error = result['status'] == 'paid' ? null : 'Payment is processing. Check its status shortly.');
      await load();
    } on Problem catch (e) { if (mounted) setState(() => error = '${e.message} Check payment status.'); }
    finally { activeOrder = null; if (mounted) setState(() => busy = false); }
  }
  void failed(PaymentFailureResponse response) { activeOrder = null; if (mounted) setState(() { busy = false; error = 'Checkout was not completed. Check payment status before retrying.'; }); }
  Future<void> sync(Json order) async {
    setState(() { busy = true; error = null; });
    try { final result = await widget.session.post('commerce/payments/${order['id']}/sync', {}); if (result['status'] == 'paid') { requestKey = null; requestInterval = null; } await load(); }
    on Problem catch (e) { if (mounted) setState(() => error = e.message); }
    finally { if (mounted) setState(() => busy = false); }
  }
  Future<void> requestRefund(Json order) async {
    final controller = TextEditingController();
    final agreed = await showCupertinoDialog<bool>(context: context, builder: (ctx) => CupertinoAlertDialog(
      title: const Text('Request a refund'),
      content: Material(child: TextField(controller: controller, maxLength: 500, decoration: const InputDecoration(labelText: 'Reason', hintText: 'Tell us why you are requesting a refund'))),
      actions: [CupertinoDialogAction(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')), CupertinoDialogAction(onPressed: () => Navigator.pop(ctx, true), child: const Text('Send request'))],
    ));
    if (agreed == true) {
      if (controller.text.trim().length < 5) { if (mounted) setState(() => error = 'Enter at least 5 characters for your refund reason.'); }
      else {
        try { await widget.session.post('commerce/payments/${order['id']}/refund', {'reason': controller.text.trim()}); await load(); }
        on Problem catch (e) { if (mounted) setState(() => error = e.message); }
      }
    }
    controller.dispose();
  }
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Membership billing')), body: SafeArea(child: Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 600), child: RefreshIndicator.adaptive(onRefresh: load, child: ListView(padding: const EdgeInsets.all(18), children: [
    if (error != null) MemberStatus(error!, retry: load, icon: CupertinoIcons.exclamationmark_circle),
    if (catalog == null) const Skeleton(LoadingShape.details)
    else ...[
      for (final plan in (catalog!['plans'] as List).cast<Json>()) Padding(padding: const EdgeInsets.only(bottom: 12), child: GroupSurface(padding: const EdgeInsets.all(18), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Premium · ${plan['interval']}', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 8), Text('${money(plan['subtotalMinor'] as num)} before tax · ${money(plan['taxMinor'] as num)} tax'),
        Text('${money(plan['totalMinor'] as num)} total'),
        const SizedBox(height: 12), FilledButton(onPressed: catalog!['checkoutAvailable'] == true && !busy ? () => begin(plan['interval'] as String) : null, child: Text(catalog!['checkoutAvailable'] == true ? 'Secure checkout' : 'Checkout unavailable')),
      ]))),
      Text('One-time payment. No automatic renewal. Refund requests are available for ${catalog!['refundDays']} days after payment.', style: Theme.of(context).textTheme.bodySmall),
      const SizedBox(height: 20), Text('Payments', style: Theme.of(context).textTheme.titleLarge),
      if (payments == null) const Skeleton(LoadingShape.details)
      else if (payments!.isEmpty) const Text('No payments yet.')
      else for (final order in payments!) Padding(padding: const EdgeInsets.only(top: 12), child: GroupSurface(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('${money(order['totalMinor'] as num)} · ${order['interval']}', style: Theme.of(context).textTheme.titleMedium),
        Text('${order['status']}'),
        if ((order['creditAppliedMinor'] as num? ?? 0) > 0) Text('${money(order['creditAppliedMinor'] as num)} referral credit applied'),
        if (order['status'] == 'pending') Wrap(spacing: 8, children: [OutlinedButton(onPressed: busy ? null : () => sync(order), child: const Text('Check status')), OutlinedButton(onPressed: busy ? null : () => open(order), child: const Text('Resume checkout'))]),
        if (order['status'] == 'paid') OutlinedButton(onPressed: busy ? null : () => requestRefund(order), child: const Text('Request refund')),
      ]))),
    ],
  ]))))));
}
