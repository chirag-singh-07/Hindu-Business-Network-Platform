import 'dart:async';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import '../auth/session.dart';
import '../core/theme/app_theme.dart';

/// A one-time session offer for free members after the first minute in Home.
class MembershipPromptHost extends StatefulWidget {
  const MembershipPromptHost({
    super.key,
    required this.session,
    required this.onViewPlans,
    required this.child,
    this.delay = const Duration(minutes: 1),
    this.clock,
  });

  final Session session;
  final Future<void> Function() onViewPlans;
  final Widget child;
  final Duration delay;
  final DateTime Function()? clock;

  @override
  State<MembershipPromptHost> createState() => _MembershipPromptHostState();
}

class _MembershipPromptHostState extends State<MembershipPromptHost> {
  Timer? _timer;
  bool _done = false;
  bool _checking = false;

  @override
  void initState() {
    super.initState();
    _timer = Timer(widget.delay, () => unawaited(_check()));
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _retryWhenReady() {
    _timer?.cancel();
    _timer = Timer(const Duration(seconds: 15), () => unawaited(_check()));
  }

  String _today() {
    final day = widget.clock?.call() ?? DateTime.now();
    return '${day.year}-${day.month.toString().padLeft(2, '0')}-${day.day.toString().padLeft(2, '0')}';
  }

  Future<void> _check() async {
    if (!mounted || _done || _checking) return;
    final lifecycle = WidgetsBinding.instance.lifecycleState;
    if ((lifecycle != null && lifecycle != AppLifecycleState.resumed) ||
        MediaQuery.viewInsetsOf(context).bottom > 0) {
      _retryWhenReady();
      return;
    }
    if (ModalRoute.of(context)?.isCurrent != true) {
      _done =
          true; // A member already visiting another screen need not be interrupted.
      return;
    }
    final userId = widget.session.userId;
    if (userId.isEmpty) {
      _retryWhenReady();
      return;
    }
    _checking = true;
    try {
      final key = 'membership_prompt_day_$userId';
      if (await widget.session.vault.read(key) == _today()) {
        _done = true;
        return;
      }
      final result = await Future.wait([
        widget.session.get('membership/me'),
        widget.session.get('commerce/catalog'),
      ]);
      if (!mounted) return;
      if (ModalRoute.of(context)?.isCurrent != true) {
        _done = true;
        return;
      }
      final membership = result[0];
      final catalog = result[1];
      _done = true;
      if (membership['tier'] == 'premium' ||
          catalog['checkoutAvailable'] != true) {
        return;
      }
      await _show(catalog, key);
    } on Object {
      _done =
          true; // The offer is optional; network or storage errors stay out of the way.
    } finally {
      _checking = false;
    }
  }

  Future<void> _show(Json catalog, String dayKey) async {
    bool hideToday = false;
    final amount = catalog['monthlyAmountMinor'];
    final price = amount is num
        ? '₹${(amount / 100).toStringAsFixed(amount % 100 == 0 ? 0 : 2)}'
        : null;
    final openPlans = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (context, update) {
          final colors = Theme.of(context).colorScheme;
          final theme = Theme.of(context);
          return Dialog(
            insetPadding: const EdgeInsets.symmetric(
              horizontal: 16,
              vertical: 24,
            ),
            clipBehavior: Clip.antiAlias,
            child: ConstrainedBox(
              constraints: BoxConstraints(
                maxWidth: 420,
                maxHeight: MediaQuery.sizeOf(context).height - 48,
              ),
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(HbnTheme.space24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        const HbnBrandMark(size: 38),
                        const Spacer(),
                        IconButton(
                          tooltip: 'Close membership offer',
                          onPressed: () => Navigator.pop(dialogContext, false),
                          icon: const Icon(CupertinoIcons.xmark),
                        ),
                      ],
                    ),
                    const SizedBox(height: HbnTheme.space24),
                    Icon(
                      CupertinoIcons.star_circle_fill,
                      size: 35,
                      color: colors.primary,
                    ),
                    const SizedBox(height: HbnTheme.space12),
                    Text(
                      'HBN PREMIUM',
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: colors.primary,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 1.4,
                      ),
                    ),
                    const SizedBox(height: HbnTheme.space8),
                    Text(
                      'Ready to grow your network?',
                      style: theme.textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: HbnTheme.space12),
                    Text(
                      'Explore Premium benefits, connect with members and review the full price before you pay.',
                      style: theme.textTheme.bodyMedium?.copyWith(
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                    if (price != null) ...[
                      const SizedBox(height: HbnTheme.space16),
                      DecoratedBox(
                        decoration: BoxDecoration(
                          color: colors.primaryContainer.withValues(alpha: .4),
                          borderRadius: BorderRadius.circular(
                            HbnTheme.radiusSmall,
                          ),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(HbnTheme.space12),
                          child: Text(
                            '$price / month before tax',
                            style: theme.textTheme.titleSmall,
                          ),
                        ),
                      ),
                    ],
                    const SizedBox(height: HbnTheme.space16),
                    CheckboxListTile.adaptive(
                      contentPadding: EdgeInsets.zero,
                      controlAffinity: ListTileControlAffinity.leading,
                      title: const Text('Don’t show again today'),
                      value: hideToday,
                      onChanged: (value) =>
                          update(() => hideToday = value ?? false),
                    ),
                    const SizedBox(height: HbnTheme.space12),
                    FilledButton.icon(
                      onPressed: () => Navigator.pop(dialogContext, true),
                      icon: const Icon(CupertinoIcons.arrow_right),
                      label: const Text('View membership plans'),
                    ),
                    const SizedBox(height: HbnTheme.space8),
                    OutlinedButton(
                      onPressed: () => Navigator.pop(dialogContext, false),
                      child: const Text('Maybe later'),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
    if (hideToday) {
      try {
        await widget.session.vault.save(dayKey, _today());
      } on Object {
        // A storage failure must not block the member from opening plans.
      }
    }
    if (mounted && openPlans == true) await widget.onViewPlans();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
