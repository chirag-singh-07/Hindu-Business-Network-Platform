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
    return Theme(
      data: dark ? HbnTheme.dark : HbnTheme.light,
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: dark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
        child: Scaffold(
          body: SafeArea(
            child: LayoutBuilder(
              builder: (context, bounds) {
                final height =
                    bounds.maxHeight + MediaQuery.viewInsetsOf(context).bottom;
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
    );
  }
}

class AuthBrand extends StatelessWidget {
  const AuthBrand({super.key, this.trailing});
  final Widget? trailing;
  @override
  Widget build(BuildContext context) => Row(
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
    final reduced = MediaQuery.disableAnimationsOf(context);
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: 24),
        Center(
          child: ClipOval(
            child: Image.asset(
              'assets/hbn.jpg',
              width: 84,
              height: 84,
              excludeFromSemantics: true,
            ),
          ),
        ),
        const SizedBox(height: 24),
        Text(
          loading ? 'Hindu Business Network' : 'Session check paused',
          textAlign: TextAlign.center,
          style: theme.textTheme.headlineSmall!.copyWith(
            fontWeight: FontWeight.w800,
            letterSpacing: -.6,
          ),
        ),
        const SizedBox(height: 12),
        if (loading) ...[
          Semantics(
            liveRegion: true,
            child: Text(
              'Checking your session…',
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyLarge,
            ),
          ),
          const SizedBox(height: 24),
          if (reduced)
            Icon(CupertinoIcons.hourglass, color: colors.primary)
          else
            Center(
              child: SizedBox(
                width: 160,
                child: LinearProgressIndicator(
                  minHeight: 5,
                  backgroundColor: colors.primaryContainer,
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
            ),
        ] else ...[
          AuthMessage(error!, isError: true),
          const SizedBox(height: 28),
          HbnPrimaryButton(label: 'Retry', onPressed: onRetry),
          const SizedBox(height: 8),
          TextButton(onPressed: onLogout, child: const Text('Sign out')),
        ],
        const SizedBox(height: 24),
      ],
    );
  }
}
