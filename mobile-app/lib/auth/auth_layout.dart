import 'dart:math' as math;

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/theme/app_theme.dart';

/// One keyboard-aware viewport for the account forms and session states.
class AuthLayout extends StatelessWidget {
  const AuthLayout({super.key, required this.builder});

  final Widget Function(BuildContext, bool compact) builder;

  @override
  Widget build(BuildContext context) {
    final dark = MediaQuery.platformBrightnessOf(context) == Brightness.dark;
    final nextTheme = dark ? HbnTheme.dark : HbnTheme.light;
    return AnimatedTheme(
      data: nextTheme,
      duration: MediaQuery.disableAnimationsOf(context)
          ? Duration.zero
          : HbnTheme.slide,
      curve: Curves.easeInOutCubic,
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: dark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
        child: Scaffold(
          body: AnimatedContainer(
            duration: MediaQuery.disableAnimationsOf(context)
                ? Duration.zero
                : HbnTheme.slide,
            curve: Curves.easeInOutCubic,
            decoration: BoxDecoration(
              gradient: RadialGradient(
                center: const Alignment(1, -1),
                radius: 1.25,
                colors: [
                  nextTheme.colorScheme.primaryContainer.withValues(
                    alpha: dark ? .25 : .45,
                  ),
                  nextTheme.scaffoldBackgroundColor,
                ],
              ),
            ),
            child: SafeArea(
              child: LayoutBuilder(
                builder: (context, bounds) {
                  final height =
                      bounds.maxHeight +
                      MediaQuery.viewInsetsOf(context).bottom;
                  return Center(
                    child: SingleChildScrollView(
                      keyboardDismissBehavior:
                          ScrollViewKeyboardDismissBehavior.onDrag,
                      padding: EdgeInsets.symmetric(
                        horizontal: HbnTheme.gutter(bounds.maxWidth),
                      ),
                      child: ConstrainedBox(
                        constraints: BoxConstraints(
                          maxWidth: 440,
                          minHeight: bounds.maxHeight.clamp(0, 840),
                        ),
                        child: builder(context, height < 680),
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class AuthBrand extends StatelessWidget {
  const AuthBrand({super.key, this.trailing});
  final Widget? trailing;
  @override
  Widget build(BuildContext context) => Row(
    children: [
      const HbnBrandMark(size: 42),
      const SizedBox(width: 10),
      Expanded(
        child: Text(
          'Hindu Business\nNetwork',
          style: Theme.of(
            context,
          ).textTheme.labelLarge!.copyWith(fontSize: 15, height: 1.12),
        ),
      ),
      ?trailing,
    ],
  );
}

class AuthMessage extends StatelessWidget {
  const AuthMessage(this.message, {super.key, this.isError = false});
  final String message;
  final bool isError;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final color = isError
        ? theme.colorScheme.error
        : theme.colorScheme.onSurfaceVariant;
    return Semantics(
      liveRegion: true,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 2),
            child: Icon(
              isError
                  ? CupertinoIcons.exclamationmark_circle
                  : CupertinoIcons.info_circle,
              size: 20,
              color: color,
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: theme.textTheme.bodyLarge!.copyWith(color: color),
            ),
          ),
        ],
      ),
    );
  }
}

class RegistrationProgress extends StatelessWidget {
  const RegistrationProgress({
    super.key,
    required this.step,
    required this.count,
    required this.onBack,
  });
  final int step, count;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final reduced = MediaQuery.disableAnimationsOf(context);
    return Column(
      children: [
        Row(
          children: [
            IconButton(
              tooltip: 'Previous step',
              onPressed: onBack,
              icon: const Icon(CupertinoIcons.chevron_left),
            ),
            Expanded(
              child: Text(
                'Create account',
                textAlign: TextAlign.center,
                style: theme.textTheme.titleMedium!.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            const SizedBox(width: 8),
            Semantics(
              liveRegion: true,
              child: Text(
                '${step + 1} of $count',
                style: theme.textTheme.labelLarge!.copyWith(
                  color: colors.primary,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            for (int i = 0; i < count; i++) ...[
              if (i > 0) const SizedBox(width: 6),
              Expanded(
                child: AnimatedContainer(
                  duration: reduced ? Duration.zero : HbnTheme.step,
                  height: 5,
                  decoration: BoxDecoration(
                    color: i <= step
                        ? colors.primary
                        : colors.outline.withValues(alpha: .24),
                    borderRadius: BorderRadius.circular(5),
                  ),
                ),
              ),
            ],
          ],
        ),
      ],
    );
  }
}

class SessionStatus extends StatelessWidget {
  const SessionStatus({
    super.key,
    required this.error,
    required this.onRetry,
    required this.onLogout,
  });
  final String? error;
  final VoidCallback? onRetry, onLogout;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final loading = error == null;
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'HBN MEMBERS',
          textAlign: TextAlign.center,
          style: theme.textTheme.labelMedium?.copyWith(
            color: colors.primary,
            fontWeight: FontWeight.w800,
            letterSpacing: 2.1,
          ),
        ),
        const SizedBox(height: 20),
        Center(child: HbnSessionMark(active: loading)),
        const SizedBox(height: 28),
        Text(
          loading ? 'Your network awaits.' : 'Connection paused',
          textAlign: TextAlign.center,
          style: theme.textTheme.headlineMedium!.copyWith(
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 10),
        if (loading) ...[
          Semantics(
            liveRegion: true,
            child: Text(
              'Opening your HBN space…',
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyLarge,
            ),
          ),
          const SizedBox(height: 24),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(CupertinoIcons.lock_shield, size: 16, color: colors.primary),
              const SizedBox(width: 7),
              Flexible(
                child: Text(
                  'Private member access',
                  textAlign: TextAlign.center,
                  style: theme.textTheme.labelMedium,
                ),
              ),
            ],
          ),
        ] else ...[
          const SizedBox(height: 12),
          AuthMessage(error!, isError: true),
          const SizedBox(height: 24),
          HbnPrimaryButton(label: 'Retry', onPressed: onRetry),
          const SizedBox(height: 8),
          TextButton(onPressed: onLogout, child: const Text('Sign out')),
        ],
      ],
    );
  }
}

class HbnSessionMark extends StatefulWidget {
  const HbnSessionMark({super.key, required this.active});

  final bool active;

  @override
  State<HbnSessionMark> createState() => _HbnSessionMarkState();
}

class _HbnSessionMarkState extends State<HbnSessionMark>
    with SingleTickerProviderStateMixin {
  late final AnimationController motion = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1180),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    syncMotion();
  }

  @override
  void didUpdateWidget(HbnSessionMark oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.active != widget.active) syncMotion();
  }

  void syncMotion() {
    if (widget.active && !MediaQuery.disableAnimationsOf(context)) {
      if (!motion.isAnimating) motion.repeat();
    } else {
      motion.stop();
      motion.value = 0;
    }
  }

  @override
  void dispose() {
    motion.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return RepaintBoundary(
      child: SizedBox.square(
        dimension: 158,
        child: Stack(
          alignment: Alignment.center,
          children: [
            CustomPaint(
              key: const Key('session-halo'),
              size: const Size.square(158),
              painter: HbnSessionHaloPainter(
                progress: motion,
                color: widget.active ? colors.primary : colors.error,
                track: colors.primaryContainer,
                active: widget.active,
              ),
            ),
            Container(
              width: 116,
              height: 116,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [colors.surface, colors.primaryContainer],
                ),
                boxShadow: [
                  BoxShadow(
                    color: colors.primary.withValues(alpha: .12),
                    blurRadius: 24,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: const HbnBrandMark(size: 92, entrance: false),
            ),
          ],
        ),
      ),
    );
  }
}

class HbnSessionHaloPainter extends CustomPainter {
  HbnSessionHaloPainter({
    required this.progress,
    required this.color,
    required this.track,
    required this.active,
  }) : super(repaint: progress);

  final Animation<double> progress;
  final Color color, track;
  final bool active;

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = size.shortestSide / 2 - 6;
    final ring = Rect.fromCircle(center: center, radius: radius);
    final base = Paint()
      ..color = track.withValues(alpha: .75)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3;
    canvas.drawCircle(center, radius, base);
    final accent = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(
      ring,
      -math.pi / 2 + (active ? 2 * math.pi * progress.value : 0),
      active ? math.pi * .66 : math.pi * 1.5,
      false,
      accent,
    );
    for (var index = 0; index < 3; index++) {
      final angle = -math.pi / 2 + index * math.pi * 2 / 3;
      final point = center + Offset(math.cos(angle), math.sin(angle)) * 63;
      canvas.drawCircle(
        point,
        3.1,
        Paint()..color = color.withValues(alpha: index == 0 ? .75 : .28),
      );
    }
  }

  @override
  bool shouldRepaint(covariant HbnSessionHaloPainter oldDelegate) =>
      color != oldDelegate.color ||
      track != oldDelegate.track ||
      active != oldDelegate.active ||
      progress != oldDelegate.progress;
}
