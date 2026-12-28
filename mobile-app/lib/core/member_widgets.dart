import 'dart:ui';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'theme/app_theme.dart';

class GroupSurface extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  const GroupSurface({
    super.key,
    required this.child,
    this.padding = EdgeInsets.zero,
  });
  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            colors.surface,
            Color.lerp(colors.surface, colors.surfaceContainer, .24)!,
          ],
        ),
        borderRadius: BorderRadius.circular(HbnTheme.radiusCard),
        border: Border.all(
          color: colors.outline.withValues(alpha: .2),
          width: .8,
        ),
        boxShadow: [
          BoxShadow(
            color: colors.primary.withValues(alpha: .055),
            blurRadius: 22,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Padding(padding: padding, child: child),
    );
  }
}

/// A restrained translucent surface for navigation and transient overlays.
class HbnGlassSurface extends StatelessWidget {
  const HbnGlassSurface({super.key, required this.child, this.radius = 32});

  final Widget child;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(radius),
        boxShadow: [
          BoxShadow(
            color: colors.shadow.withValues(alpha: dark ? .24 : .12),
            blurRadius: 30,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(radius),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: colors.surface.withValues(alpha: dark ? .78 : .82),
              border: Border.all(
                color: colors.outline.withValues(alpha: dark ? .32 : .24),
              ),
              borderRadius: BorderRadius.circular(radius),
            ),
            child: child,
          ),
        ),
      ),
    );
  }
}

class MemberStatus extends StatelessWidget {
  final String title;
  final String? detail;
  final IconData icon;
  final VoidCallback? retry;
  const MemberStatus(
    this.title, {
    super.key,
    required this.icon,
    this.detail,
    this.retry,
  });
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return Semantics(
      liveRegion: true,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 32, horizontal: 20),
        child: Column(
          children: [
            CircleAvatar(
              radius: 28,
              backgroundColor: colors.primaryContainer,
              foregroundColor: colors.primary,
              child: Icon(icon, size: 26),
            ),
            const SizedBox(height: 14),
            Text(
              title,
              textAlign: TextAlign.center,
              style: theme.textTheme.titleMedium!.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            if (detail != null) ...[
              const SizedBox(height: 6),
              Text(
                detail!,
                textAlign: TextAlign.center,
                style: theme.textTheme.bodyLarge,
              ),
            ],
            if (retry != null)
              TextButton(onPressed: retry, child: const Text('Retry')),
          ],
        ),
      ),
    );
  }
}

class MemberLoading extends StatelessWidget {
  const MemberLoading({super.key});
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.all(16),
    child: Center(
      child: Semantics(
        label: 'Loading',
        child: CupertinoActivityIndicator(
          animating: !MediaQuery.disableAnimationsOf(context),
        ),
      ),
    ),
  );
}

class ToggleGlyph extends StatelessWidget {
  final bool selected;
  final IconData icon, filled;
  const ToggleGlyph({
    super.key,
    required this.selected,
    required this.icon,
    required this.filled,
  });
  @override
  Widget build(BuildContext context) => AnimatedSwitcher(
    duration: MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 220),
    switchInCurve: Curves.easeOutBack,
    transitionBuilder: (child, anim) =>
        ScaleTransition(scale: anim, child: child),
    child: Icon(
      selected ? filled : icon,
      key: ValueKey(selected),
      color: selected
          ? Theme.of(context).colorScheme.primary
          : Theme.of(context).colorScheme.onSurfaceVariant,
    ),
  );
}

enum LoadingShape { people, post, profile, bubbles, photo, details, session }

class Skeleton extends StatefulWidget {
  const Skeleton(this.shape, {super.key});
  final LoadingShape shape;
  @override
  State<Skeleton> createState() => _SkeletonState();
}

class _SkeletonState extends State<Skeleton>
    with SingleTickerProviderStateMixin {
  late final pulse = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 920),
    lowerBound: .48,
    upperBound: 1,
  );
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      pulse.stop();
      pulse.value = 1;
    } else if (!pulse.isAnimating) {
      pulse.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    Widget bar(double width, {double height = 12}) => FractionallySizedBox(
      widthFactor: width,
      child: Container(
        height: height,
        decoration: BoxDecoration(
          color: c.onSurface.withValues(alpha: .12),
          borderRadius: BorderRadius.circular(12),
        ),
      ),
    );
    Widget person({bool large = false}) => Row(
      children: [
        CircleAvatar(
          radius: large ? 40 : 23,
          backgroundColor: c.onSurface.withValues(alpha: .11),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              bar(.55, height: 16),
              const SizedBox(height: 10),
              bar(.86),
            ],
          ),
        ),
      ],
    );
    Widget lines() => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        bar(.98),
        const SizedBox(height: 10),
        bar(.76),
        const SizedBox(height: 10),
        bar(.53),
      ],
    );
    final content = switch (widget.shape) {
      LoadingShape.photo => ColoredBox(
        color: c.onSurface.withValues(alpha: .1),
        child: const SizedBox.expand(),
      ),
      LoadingShape.session => bar(.5, height: 7),
      LoadingShape.bubbles => Column(
        children: [
          for (var i = 0; i < 5; i++)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 9),
              child: Align(
                alignment: i.isEven
                    ? Alignment.centerLeft
                    : Alignment.centerRight,
                child: bar(i.isEven ? .62 : .45, height: i == 2 ? 72 : 40),
              ),
            ),
        ],
      ),
      LoadingShape.people => Column(
        children: [
          for (var i = 0; i < 4; i++)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: person(),
            ),
        ],
      ),
      _ => GroupSurface(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            person(large: widget.shape == LoadingShape.profile),
            const SizedBox(height: 20),
            lines(),
            if (widget.shape == LoadingShape.post) ...[
              const SizedBox(height: 18),
              bar(1, height: 160),
            ],
            const SizedBox(height: 18),
            bar(.48, height: 24),
          ],
        ),
      ),
    };
    return Semantics(
      label: 'Loading',
      liveRegion: true,
      child: ExcludeSemantics(
        child: RepaintBoundary(
          child: FadeTransition(opacity: pulse, child: content),
        ),
      ),
    );
  }
}
