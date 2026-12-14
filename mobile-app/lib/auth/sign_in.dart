import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/theme/app_theme.dart';

class SignIn extends StatelessWidget {
  const SignIn({
    super.key,
    required this.formKey,
    required this.email,
    required this.password,
    required this.notice,
    required this.error,
    required this.busy,
    required this.onIntroduction,
    required this.onSubmit,
    required this.onForgot,
    required this.onRegister,
    required this.onVerify,
  });

  final GlobalKey<FormState> formKey;
  final Widget email, password;
  final String notice, error;
  final bool busy;
  final VoidCallback onIntroduction, onSubmit, onForgot, onRegister, onVerify;

  @override
  Widget build(BuildContext context) {
    final dark = MediaQuery.platformBrightnessOf(context) == Brightness.dark;
    final theme = dark ? HbnTheme.dark : HbnTheme.light;
    return Theme(
      data: theme,
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: dark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
        child: Scaffold(
          body: SafeArea(
            child: LayoutBuilder(
              builder: (context, bounds) {
                final compact =
                    bounds.maxHeight + MediaQuery.viewInsetsOf(context).bottom <
                    680;
                final gutter = HbnTheme.gutter(bounds.maxWidth);
                return SingleChildScrollView(
                  keyboardDismissBehavior:
                      ScrollViewKeyboardDismissBehavior.onDrag,
                  padding: EdgeInsets.symmetric(horizontal: gutter),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: BoxConstraints(
                        maxWidth: 440,
                        minHeight: bounds.maxHeight.clamp(0, 840),
                      ),
                      child: Form(
                        key: formKey,
                        autovalidateMode: AutovalidateMode.onUnfocus,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            _credentials(theme, compact),
                            _actions(theme, compact),
                          ],
                        ),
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

  Widget _credentials(ThemeData theme, bool compact) {
    final colors = theme.colorScheme;
    final type = theme.textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(height: compact ? 4 : 16),
        Row(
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
                style: type.labelLarge!.copyWith(fontSize: 15, height: 1.12),
              ),
            ),
            IconButton(
              tooltip: 'View introduction',
              onPressed: busy ? null : onIntroduction,
              color: colors.primary,
              icon: const Icon(Icons.help_outline_rounded),
            ),
          ],
        ),
        SizedBox(height: compact ? 12 : 24),
        if (!compact) ...[
          CircleAvatar(
            radius: 24,
            backgroundColor: colors.primaryContainer,
            foregroundColor: colors.primary,
            child: const Icon(Icons.lock_outline_rounded),
          ),
          const SizedBox(height: 16),
        ],
        Semantics(
          header: true,
          child: Text('Welcome back', style: type.headlineLarge),
        ),
        const SizedBox(height: 8),
        Text('Sign in to your member account.', style: type.bodyLarge),
        if (notice.isNotEmpty) ...[
          const SizedBox(height: 12),
          Semantics(
            liveRegion: true,
            child: Text(notice, style: type.bodyLarge),
          ),
        ],
        SizedBox(height: compact ? 16 : 24),
        AutofillGroup(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [email, const SizedBox(height: 16), password],
          ),
        ),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton(
            onPressed: busy ? null : onForgot,
            child: const Text('Forgot password?'),
          ),
        ),
      ],
    );
  }

  Widget _actions(ThemeData theme, bool compact) => Padding(
    padding: EdgeInsets.symmetric(vertical: compact ? 8 : 16),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (error.isNotEmpty) ...[
          Semantics(
            liveRegion: true,
            child: Text(
              error,
              style: theme.textTheme.bodyLarge!.copyWith(
                color: theme.colorScheme.error,
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],
        HbnPrimaryButton(label: 'Sign in', busy: busy, onPressed: onSubmit),
        const SizedBox(height: 12),
        OutlinedButton(
          onPressed: busy ? null : onRegister,
          child: const Text('Create account', textAlign: TextAlign.center),
        ),
        const SizedBox(height: 4),
        TextButton(
          onPressed: busy ? null : onVerify,
          child: const Text('Verify email'),
        ),
      ],
    ),
  );
}
