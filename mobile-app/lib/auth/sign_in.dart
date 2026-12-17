import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'auth_layout.dart';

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
  });

  final GlobalKey<FormState> formKey;
  final Widget email, password;
  final String notice, error;
  final bool busy;
  final VoidCallback onIntroduction, onSubmit, onForgot, onRegister;

  @override
  Widget build(BuildContext context) {
    return AuthLayout(
      builder: (context, compact) {
        final theme = Theme.of(context);
        return Form(
          key: formKey,
          autovalidateMode: AutovalidateMode.onUnfocus,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [_credentials(theme, compact), _actions(compact)],
          ),
        );
      },
    );
  }

  Widget _credentials(ThemeData theme, bool compact) {
    final colors = theme.colorScheme;
    final type = theme.textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(height: compact ? 4 : 16),
        AuthBrand(
          trailing: IconButton(
            tooltip: 'View introduction',
            onPressed: busy ? null : onIntroduction,
            color: colors.primary,
            icon: const Icon(CupertinoIcons.question_circle),
          ),
        ),
        SizedBox(height: compact ? 12 : 24),
        if (!compact) ...[
          CircleAvatar(
            radius: 24,
            backgroundColor: colors.primaryContainer,
            foregroundColor: colors.primary,
            child: const Icon(CupertinoIcons.lock),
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
          AuthMessage(notice),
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

  Widget _actions(bool compact) => Padding(
    padding: EdgeInsets.symmetric(vertical: compact ? 8 : 16),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (error.isNotEmpty) ...[
          AuthMessage(error, isError: true),
          const SizedBox(height: 12),
        ],
        HbnPrimaryButton(label: 'Sign in', busy: busy, onPressed: onSubmit),
        const SizedBox(height: 12),
        OutlinedButton(
          onPressed: busy ? null : onRegister,
          child: const Text('Create account', textAlign: TextAlign.center),
        ),
      ],
    ),
  );
}
