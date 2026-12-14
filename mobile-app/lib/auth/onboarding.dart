import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/theme/app_theme.dart';
import 'market_art.dart';

class Onboarding extends StatelessWidget {
  const Onboarding({
    super.key,
    required this.slide,
    required this.onSlide,
    required this.onSignIn,
    required this.onRegister,
    required this.busy,
    required this.error,
  });

  final int slide;
  final ValueChanged<int> onSlide;
  final VoidCallback onSignIn;
  final VoidCallback onRegister;
  final bool busy;
  final String error;

  static const pages = [
    (
      'Find your\nbusiness community.',
      'Discover other members, share your work and start conversations.',
      'Explore HBN',
    ),
    (
      'Start a conversation.',
      'Post a photo of your latest work, ask for advice or share a recommendation.',
      'Next',
    ),
    (
      'Save what inspires you.',
      'Bookmark a post to keep it handy while you explore the network.',
      'Create account',
    ),
  ];

  bool get last => slide == pages.length - 1;

  @override
  Widget build(BuildContext context) {
    final dark = MediaQuery.platformBrightnessOf(context) == Brightness.dark;
    final theme = dark ? HbnTheme.dark : HbnTheme.light;
    final reduced = MediaQuery.disableAnimationsOf(context);
    return Theme(
      data: theme,
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: dark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
        child: Scaffold(
          body: SafeArea(
            child: LayoutBuilder(
              builder: (context, bounds) {
                final compact = bounds.maxHeight < 660;
                final wide =
                    bounds.maxWidth >= 640 &&
                    bounds.maxWidth > bounds.maxHeight;
                final art = _illustration(reduced);
                final copy = _copy(theme, reduced);
                final actions = _actions(compact);
                final introduction = Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    SizedBox(height: compact ? 4 : 16),
                    ConstrainedBox(
                      constraints: const BoxConstraints(minHeight: 48),
                      child: _header(theme),
                    ),
                    SizedBox(height: compact ? 8 : 16),
                    Center(
                      child: ConstrainedBox(
                        constraints: BoxConstraints(
                          maxWidth: wide
                              ? 440
                              : (bounds.maxHeight * .65 - 104).clamp(208, 440),
                        ),
                        child: art,
                      ),
                    ),
                    SizedBox(height: compact ? 12 : 16),
                    if (!wide) copy,
                  ],
                );
                return SingleChildScrollView(
                  padding: EdgeInsets.symmetric(
                    horizontal: HbnTheme.gutter(bounds.maxWidth),
                  ),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: BoxConstraints(
                        maxWidth: wide ? 880 : 440,
                        minHeight: bounds.maxHeight,
                      ),
                      child: wide
                          ? Row(
                              children: [
                                Expanded(child: introduction),
                                const SizedBox(width: 24),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.stretch,
                                    children: [copy, actions],
                                  ),
                                ),
                              ],
                            )
                          : Column(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [introduction, actions],
                            ),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      ),
    );
  }

  Widget _illustration(bool reduced) => GestureDetector(
    onHorizontalDragEnd: busy
        ? null
        : (details) {
            final speed = details.primaryVelocity ?? 0;
            if (speed < -80 && !last) onSlide(slide + 1);
            if (speed > 80 && slide > 0) onSlide(slide - 1);
          },
    child: AnimatedSwitcher(
      duration: reduced ? Duration.zero : HbnTheme.slide,
      child: MarketArt(slide, key: ValueKey(slide)),
    ),
  );

  Widget _actions(bool compact) => Padding(
    padding: EdgeInsets.only(top: compact ? 12 : 24, bottom: compact ? 4 : 16),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Builder(
          builder: (context) => HbnPrimaryButton(
            label: pages[slide].$3,
            busy: busy,
            onPressed: last
                ? onRegister
                : () {
                    // Start the next page at the top even with enlarged text.
                    Scrollable.of(context).position.jumpTo(0);
                    onSlide(slide + 1);
                  },
          ),
        ),
        const SizedBox(height: 4),
        TextButton(
          onPressed: busy ? null : onSignIn,
          child: const Text(
            'Already a member? Sign in',
            textAlign: TextAlign.center,
          ),
        ),
      ],
    ),
  );

  Widget _header(ThemeData theme) => Row(
    children: [
      ClipOval(
        child: Image.asset(
          'assets/hbn.jpg',
          width: 42,
          height: 42,
          fit: BoxFit.cover,
          excludeFromSemantics: true,
        ),
      ),
      const SizedBox(width: 10),
      Expanded(
        child: Text(
          'Hindu Business\nNetwork',
          style: theme.textTheme.labelLarge!.copyWith(
            fontSize: 15,
            height: 1.12,
          ),
        ),
      ),
      if (!last)
        TextButton(
          onPressed: busy ? null : onSignIn,
          child: const Text('Skip'),
        ),
    ],
  );

  Widget _copy(ThemeData theme, bool reduced) {
    final colors = theme.colorScheme;
    final (title, description, _) = pages[slide];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Semantics(
          label: 'Introduction, page ${slide + 1} of ${pages.length}',
          liveRegion: true,
          excludeSemantics: true,
          child: Row(
            children: [
              for (int i = 0; i < pages.length; i++)
                AnimatedContainer(
                  duration: reduced ? Duration.zero : HbnTheme.step,
                  width: i == slide ? 26 : 7,
                  height: 7,
                  margin: const EdgeInsets.only(right: 6),
                  decoration: BoxDecoration(
                    color: i == slide ? colors.primary : colors.outline,
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
              const Spacer(),
              Text(
                '0${slide + 1} / 0${pages.length}',
                style: theme.textTheme.labelLarge!.copyWith(
                  color: colors.primary,
                  letterSpacing: .8,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Semantics(
          header: true,
          child: Text(title, style: theme.textTheme.headlineLarge),
        ),
        const SizedBox(height: 8),
        Text(description, style: theme.textTheme.bodyLarge),
        if (error.isNotEmpty) ...[
          const SizedBox(height: 12),
          Semantics(
            liveRegion: true,
            child: Text(
              error,
              style: theme.textTheme.bodyLarge!.copyWith(color: colors.error),
            ),
          ),
        ],
      ],
    );
  }
}
