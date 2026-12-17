import 'dart:async';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'session.dart';
import '../core/theme/app_theme.dart';
import 'auth_layout.dart';
import 'onboarding.dart';
import 'sign_in.dart';

enum StepId {
  loading,
  failed,
  welcome,
  login,
  register,
  verify,
  forgot,
  reset,
  home,
}

class AuthGate extends StatefulWidget {
  final Widget Function(String, VoidCallback, Session) home;
  final Session? session;
  const AuthGate({super.key, required this.home, this.session});
  @override
  State<AuthGate> createState() => _GateState();
}

class _GateState extends State<AuthGate> with WidgetsBindingObserver {
  late final session = widget.session ?? Session(Api(), Vault());
  StepId page = StepId.loading;
  String email = '', notice = '', error = '';
  bool busy = false, accepted = false;
  int slide = 0, seconds = 0;
  Timer? tick;
  var form = GlobalKey<FormState>();
  final fields = <String, TextEditingController>{};
  final visible = <String>{};
  TextEditingController field(String key) => fields.putIfAbsent(
    key,
    () => TextEditingController(text: key == 'countryCode' ? 'IN' : ''),
  );
  String val(String name) => field(name).text.trim();
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    session.onExpired = () {
      if (mounted && page == StepId.home) {
        Navigator.of(context).popUntil((r) => r.isFirst);
        go(StepId.login, 'Please sign in again.');
      }
    };
    run(restore);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    session.onExpired = null;
    tick?.cancel();
    for (final f in fields.values) {
      f.dispose();
    }
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && page == StepId.home && !busy) {
      run(() async {
        final current = await session.check();
        if (mounted && current != email) {
          Navigator.of(context).popUntil((r) => r.isFirst);
          go(StepId.login, 'Please sign in again.');
        }
      });
    }
  }

  void go(StepId next, [String msg = '']) {
    if (!mounted) return;
    FocusScope.of(context).unfocus();
    for (final key in fields.keys) {
      if (key != 'email') fields[key]!.text = key == 'countryCode' ? 'IN' : '';
    }
    form = GlobalKey<FormState>();
    visible.clear();
    accepted = false;
    step = 0;
    setState(() {
      page = next;
      error = '';
      notice = msg;
    });
  }

  Future<void> run(Future<void> Function() task) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = '';
      notice = '';
    });
    try {
      await task();
    } catch (e) {
      if (!mounted) return;
      if (page == StepId.home) {
        Navigator.of(context).popUntil((r) => r.isFirst);
      }
      setState(() {
        if (page == StepId.loading || page == StepId.home) page = StepId.failed;
        error = e is Problem
            ? e.message
            : 'Could not access secure storage. Unlock your phone and retry.';
      });
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> restore() async {
    if (page != StepId.loading) go(StepId.loading);
    final current = await session.check();
    if (current != null) {
      email = current;
      go(StepId.home);
      return;
    }
    final seen = await session.vault.read('intro');
    go(seen == null ? StepId.welcome : StepId.login);
  }

  void begin(StepId target) => run(() async {
    await session.vault.save('intro', 'yes');
    go(target);
  });
  void logout() => run(() async {
    go(StepId.loading);
    final revoked = await session.logout();
    if (!mounted) return;
    email = '';
    field('email').clear();
    go(
      StepId.login,
      revoked
          ? 'Signed out.'
          : 'Signed out locally. Server sign-out could not be confirmed.',
    );
  });
  void cooldown() {
    tick?.cancel();
    seconds = 45;
    tick = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return;
      setState(() => seconds--);
      if (seconds == 0) t.cancel();
    });
  }

  void useCode(StepId target) {
    if (!validEmail(val('email'))) {
      setState(() => error = 'Enter the email address that received the code.');
      return;
    }
    go(target);
  }

  void submit({bool resend = false}) {
    if (resend) {
      if (!validEmail(val('email'))) {
        setState(() => error = 'Enter a valid email address.');
        return;
      }
    } else if (!form.currentState!.validate()) {
      return;
    }
    if (page == StepId.register && step < 3) {
      changeStep(step + 1);
      return;
    }
    FocusScope.of(context).unfocus();
    run(() async {
      final address = val('email');
      final Json data = {'email': address};
      final api = session.api;
      if (resend || page == StepId.forgot) {
        await api.call(
          page == StepId.verify
              ? 'auth/verify-email/resend'
              : 'auth/password/forgot',
          body: data,
        );
        if (!mounted) return;
        cooldown();
        field('code').clear();
        if (page == StepId.forgot) {
          go(
            StepId.reset,
            'If the account is eligible, a code will arrive by email.',
          );
        } else {
          notice = 'Check your inbox for a new code.';
        }
        return;
      }
      if (page == StepId.register) {
        for (final k in labels.keys) {
          data[k] = val(k);
        }
        data['countryCode'] = val('countryCode').toUpperCase();
        data['phone'] = val('phone').replaceAll(RegExp(r'[ ()-]'), '');
        data['password'] = field('password').text;
        data['termsAccepted'] = accepted;
        await api.call('auth/register', body: data);
        if (!mounted) return;
        cooldown();
        go(
          StepId.verify,
          'If your address is eligible, check your inbox for a code.',
        );
        return;
      }
      if (page == StepId.reset) {
        await api.call(
          'auth/password/reset',
          body: {
            ...data,
            'code': val('code'),
            'newPassword': field('password').text,
          },
        );
        go(StepId.login, 'Password updated. Sign in with your new password.');
        return;
      }
      final verify = page == StepId.verify;
      await session.login(verify ? 'verify-email' : 'login', {
        ...data,
        if (verify) 'code': val('code') else 'password': field('password').text,
      });
      if (!mounted) return;
      go(StepId.loading);
      await restore();
    });
  }

  static const labels = {
    'firstName': 'First name',
    'lastName': 'Last name',
    'phone': 'Phone number',
    'addressLine1': 'Street address',
    'city': 'City',
    'state': 'State or region',
    'countryCode': 'Country code',
    'postalCode': 'Postal code',
  };
  bool validEmail(String s) =>
      s.length <= 254 && RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(s);
  Widget input(String name, String label, {String? hint, bool last = false}) {
    final pass = name == 'password' || name == 'confirm', code = name == 'code';
    final done = last || (page == StepId.login && pass);
    final input = TextFormField(
      textAlign: code ? TextAlign.center : TextAlign.start,
      textInputAction: done ? TextInputAction.done : TextInputAction.next,
      onFieldSubmitted: page == StepId.login && pass && !busy
          ? (_) => submit()
          : null,
      key: ValueKey(name),
      controller: field(name),
      enabled: !busy,
      keyboardType: code
          ? TextInputType.number
          : name == 'email'
          ? TextInputType.emailAddress
          : name == 'phone'
          ? TextInputType.phone
          : TextInputType.text,
      autofillHints: code
          ? const [AutofillHints.oneTimeCode]
          : name == 'email'
          ? const [AutofillHints.email]
          : pass
          ? [
              page == StepId.login
                  ? AutofillHints.password
                  : AutofillHints.newPassword,
            ]
          : null,
      obscureText: pass && !visible.contains(name),
      textCapitalization: name == 'countryCode'
          ? TextCapitalization.characters
          : labels.containsKey(name)
          ? TextCapitalization.words
          : TextCapitalization.none,
      autocorrect: false,
      enableSuggestions: !pass,
      inputFormatters: code
          ? [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(6),
            ]
          : null,
      style: code
          ? const TextStyle(
              letterSpacing: 4,
              fontSize: 18,
              fontWeight: FontWeight.w600,
            )
          : null,
      decoration: InputDecoration(
        hintText: hint,
        errorMaxLines: 6,
        prefixIcon: code ? null : Icon(icons[name], size: 20),
        suffixIcon: pass
            ? IconButton(
                tooltip: visible.contains(name)
                    ? 'Hide password'
                    : 'Show password',
                onPressed: busy
                    ? null
                    : () => setState(() {
                        if (!visible.add(name)) visible.remove(name);
                      }),
                icon: Icon(
                  visible.contains(name)
                      ? CupertinoIcons.eye_slash
                      : CupertinoIcons.eye,
                ),
              )
            : null,
      ),
      validator: (raw) {
        final v = pass ? raw! : raw!.trim();
        if (v.isEmpty) return 'Enter your ${label.toLowerCase()}.';
        final max = switch (name) {
          'firstName' || 'lastName' => 60,
          'addressLine1' => 160,
          'city' || 'state' => 80,
          'postalCode' => 20,
          'email' => 254,
          _ => 128,
        };
        if (v.length > max) return 'Use at most $max characters.';
        if (name == 'email' && !validEmail(v)) {
          return 'Use a valid email address.';
        }
        if (name == 'phone' &&
            !RegExp(
              r'^\+?[1-9]\d{7,14}$',
            ).hasMatch(v.replaceAll(RegExp(r'[ ()-]'), ''))) {
          return 'Include the country calling code and 8–15 digits.';
        }
        if (name == 'countryCode' && !RegExp(r'^[a-zA-Z]{2}$').hasMatch(v)) {
          return 'Use two letters, such as IN.';
        }
        if (name == 'postalCode' &&
            val('countryCode').toUpperCase() == 'IN' &&
            !RegExp(r'^[1-9]\d{5}$').hasMatch(v)) {
          return 'Enter a six-digit PIN code.';
        }
        if (code && v.length != 6) {
          return 'The code must contain six digits.';
        }
        if (pass && page != StepId.login && v.length < 12) {
          return 'Use 12–128 characters.';
        }
        if (name == 'confirm' && v != field('password').text) {
          return 'Passwords do not match.';
        }
        return null;
      },
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ExcludeSemantics(
          child: Builder(
            builder: (context) =>
                Text(label, style: Theme.of(context).textTheme.labelLarge),
          ),
        ),
        const SizedBox(height: 8),
        Semantics(label: label, child: input),
      ],
    );
  }

  int step = 0;
  static const groups = [
    ['firstName', 'lastName', 'email'],
    ['phone', 'countryCode', 'postalCode'],
    ['addressLine1', 'city', 'state'],
    ['password', 'confirm'],
  ];
  static const hints = {
    'firstName': 'Your first name',
    'lastName': 'Your last name',
    'email': 'you@example.com',
    'phone': '+91 98765 43210',
    'countryCode': 'IN',
    'postalCode': '400001',
    'addressLine1': 'Building, street and locality',
    'city': 'Mumbai',
    'state': 'Maharashtra',
    'password': '12–128 characters',
    'confirm': 'Repeat your password',
    'code': '000000',
  };
  static const icons = {
    'firstName': CupertinoIcons.person,
    'lastName': CupertinoIcons.person,
    'email': CupertinoIcons.envelope,
    'phone': CupertinoIcons.phone,
    'countryCode': CupertinoIcons.globe,
    'postalCode': CupertinoIcons.map_pin,
    'addressLine1': CupertinoIcons.house,
    'city': Icons.location_city_rounded,
    'state': CupertinoIcons.map,
    'password': CupertinoIcons.lock,
    'confirm': CupertinoIcons.lock,
    'code': CupertinoIcons.number,
  };
  void changeStep(int next) {
    FocusScope.of(context).unfocus();
    setState(() {
      step = next;
      form = GlobalKey<FormState>();
      error = '';
      notice = '';
      visible.clear();
    });
  }

  void back() {
    if (busy) return;
    if (page == StepId.welcome && slide > 0) {
      setState(() => slide--);
    } else if (page == StepId.register && step > 0) {
      changeStep(step - 1);
    } else {
      go(StepId.login);
    }
  }

  Widget link(String title, VoidCallback action) =>
      TextButton(onPressed: busy ? null : action, child: Text(title));
  Widget legal(String title, String path) => link(title, () async {
    try {
      if (await launchUrl(
        Uri.https('members.hindubusinessnetwork.in', '/$path'),
        mode: LaunchMode.externalApplication,
      )) {
        return;
      }
    } catch (_) {}
    if (mounted) {
      setState(
        () => error =
            'Open members.hindubusinessnetwork.in/$path in your browser.',
      );
    }
  });
  Widget accountForm(BuildContext context, bool compact) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final signup = page == StepId.register;
    final reset = page == StepId.reset;
    final verify = page == StepId.verify;
    final (title, subtitle, action) = switch (page) {
      StepId.register => (
        const [
          'Your details',
          'Contact details',
          'Your address',
          'Secure your account',
        ][step],
        const [
          'We’ll send a verification code to this email.',
          'Include your calling code and two-letter country code.',
          'Enter your street address, city and state.',
          'Choose a password with 12–128 characters.',
        ][step],
        step == groups.length - 1 ? 'Create account' : 'Continue',
      ),
      StepId.verify => (
        'Verify your email',
        'Enter the six digits from your email.',
        'Verify and sign in',
      ),
      StepId.forgot => (
        'Forgot password?',
        'Enter your account email to request a reset code.',
        'Send reset code',
      ),
      StepId.reset => (
        'Reset password',
        'Use 12–128 characters.',
        'Update password',
      ),
      _ => throw StateError('Unexpected account form'),
    };
    final fieldNames = signup
        ? groups[step]
        : [
            if (page == StepId.forgot) 'email' else 'code',
            if (reset) ...['password', 'confirm'],
          ];
    final titles = {
      ...labels,
      'email': 'Email address',
      'password': reset ? 'New password' : 'Password',
      'confirm': 'Confirm password',
      'code': reset ? 'Reset code' : 'Verification code',
    };
    final primary = HbnPrimaryButton(
      label: action,
      busy: busy,
      onPressed: () => submit(),
    );
    final content = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SizedBox(height: compact ? 4 : 16),
        if (signup)
          RegistrationProgress(
            step: step,
            count: groups.length,
            onBack: busy ? null : back,
          )
        else
          const AuthBrand(),
        SizedBox(height: compact || reset ? 16 : 24),
        if (!signup && !reset && !compact) ...[
          Align(
            alignment: Alignment.centerLeft,
            child: CircleAvatar(
              radius: 24,
              backgroundColor: colors.primaryContainer,
              foregroundColor: colors.primary,
              child: const Icon(CupertinoIcons.envelope),
            ),
          ),
          const SizedBox(height: 16),
        ],
        Semantics(
          header: true,
          child: Text(title, style: theme.textTheme.headlineLarge),
        ),
        const SizedBox(height: 8),
        Text(
          verify && notice.isNotEmpty ? notice : subtitle,
          style: theme.textTheme.bodyLarge,
        ),
        if (verify || reset) ...[
          const SizedBox(height: 6),
          Text(val('email'), style: theme.textTheme.titleSmall),
          Align(
            alignment: Alignment.centerLeft,
            child: link(
              'Change email',
              () => go(verify ? StepId.register : StepId.forgot),
            ),
          ),
        ],
        if (notice.isNotEmpty && !verify) ...[
          const SizedBox(height: 12),
          AuthMessage(notice),
        ],
        SizedBox(height: compact || reset ? 16 : 24),
        AutofillGroup(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (final name in fieldNames) ...[
                if (name != fieldNames.first) SizedBox(height: reset ? 12 : 16),
                input(
                  name,
                  titles[name]!,
                  hint: hints[name],
                  last: name == fieldNames.last,
                ),
              ],
            ],
          ),
        ),
        if (signup && step == 0)
          Align(
            alignment: Alignment.centerLeft,
            child: link(
              'I have a verification code',
              () => useCode(StepId.verify),
            ),
          ),
        if (signup && step == groups.length - 1) ...[
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            children: [
              legal('Terms of service', 'terms-of-service'),
              legal('Privacy policy', 'privacy-policy'),
            ],
          ),
          FormField<bool>(
            validator: (_) => accepted ? null : 'Accept the terms to continue.',
            builder: (state) => Column(
              children: [
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  title: const Text('I agree to the terms and privacy policy.'),
                  value: state.value ?? accepted,
                  onChanged: busy
                      ? null
                      : (v) {
                          accepted = v ?? false;
                          state.didChange(accepted);
                        },
                ),
                if (state.hasError)
                  AuthMessage(state.errorText!, isError: true),
              ],
            ),
          ),
        ],
        if (error.isNotEmpty) ...[
          const SizedBox(height: 16),
          AuthMessage(error, isError: true),
        ],
        const SizedBox(height: 20),
        if (!signup) ...[
          primary,
          const SizedBox(height: 8),
          if (page == StepId.forgot)
            link('I have a reset code', () => useCode(StepId.reset))
          else
            TextButton(
              onPressed: seconds > 0 || busy
                  ? null
                  : () => submit(resend: true),
              style: TextButton.styleFrom(
                disabledForegroundColor: colors.onSurfaceVariant,
              ),
              child: Text(
                seconds > 0 ? 'Resend in ${seconds}s' : 'Resend code',
              ),
            ),
        ],
      ],
    );
    return Form(
      key: form,
      autovalidateMode: AutovalidateMode.onUnfocus,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          content,
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (signup) primary,
              const SizedBox(height: 8),
              link('Back to sign in', () => go(StepId.login)),
              SizedBox(height: compact ? 4 : 16),
            ],
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (page == StepId.home) return widget.home(email, logout, session);
    final canReturn =
        [
          StepId.verify,
          StepId.register,
          StepId.forgot,
          StepId.reset,
        ].contains(page) ||
        page == StepId.welcome && slide > 0;
    return PopScope(
      canPop: !busy && !canReturn,
      onPopInvokedWithResult: (done, _) {
        if (!done && !busy && canReturn) back();
      },
      child: page == StepId.welcome
          ? Onboarding(
              slide: slide,
              busy: busy,
              error: error,
              onSlide: (index) => setState(() => slide = index),
              onSignIn: () => begin(StepId.login),
              onRegister: () => begin(StepId.register),
            )
          : page == StepId.login
          ? SignIn(
              formKey: form,
              email: input('email', 'Email address', hint: hints['email']),
              password: input(
                'password',
                'Password',
                hint: 'Enter your password',
              ),
              busy: busy,
              error: error,
              notice: notice,
              onIntroduction: () {
                slide = 0;
                go(StepId.welcome);
              },
              onForgot: () => go(StepId.forgot),
              onRegister: () => go(StepId.register),
              onSubmit: () => submit(),
            )
          : AuthLayout(
              key: ValueKey((page, step)),
              builder: (context, compact) {
                if (page == StepId.loading || page == StepId.failed) {
                  return SessionStatus(
                    error: page == StepId.failed ? error : null,
                    onRetry: busy ? null : () => run(restore),
                    onLogout: busy ? null : logout,
                  );
                }
                return accountForm(context, compact);
              },
            ),
    );
  }
}
