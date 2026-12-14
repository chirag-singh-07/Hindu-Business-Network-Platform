import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'session.dart';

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

  void submit({bool resend = false}) {
    if (resend) {
      if (!validEmail(val('email'))) {
        setState(() => error = 'Enter a valid email address.');
        return;
      }
    } else if (!form.currentState!.validate()) {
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
  Widget input(String name, String label, {String? hint}) {
    final pass = name == 'password' || name == 'confirm', code = name == 'code';
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: TextFormField(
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
                letterSpacing: 8,
                fontSize: 23,
                fontWeight: FontWeight.w700,
              )
            : null,
        decoration: InputDecoration(
          labelText: label,
          hintText: hint,
          errorMaxLines: 3,
          suffixIcon: pass
              ? IconButton(
                  tooltip: visible.contains(name)
                      ? 'Hide password'
                      : 'Show password',
                  onPressed: () => setState(() {
                    if (!visible.add(name)) visible.remove(name);
                  }),
                  icon: Icon(
                    visible.contains(name)
                        ? Icons.visibility_off_outlined
                        : Icons.visibility_outlined,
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
            return 'Enter the six digits from your email.';
          }
          if (pass && page != StepId.login && v.length < 12) {
            return 'Use 12–128 characters.';
          }
          if (name == 'confirm' && v != field('password').text) {
            return 'Passwords do not match.';
          }
          return null;
        },
      ),
    );
  }

  Widget button(String title, VoidCallback action) => FilledButton(
    style: FilledButton.styleFrom(
      minimumSize: const Size.fromHeight(54),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
    ),
    onPressed: busy ? null : action,
    child: busy
        ? const SizedBox.square(
            dimension: 22,
            child: CircularProgressIndicator(strokeWidth: 2),
          )
        : Text(title),
  );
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
  Widget get logo => Row(
    children: [
      ClipOval(
        child: Image.asset(
          'assets/hbn.jpg',
          width: 44,
          height: 44,
          fit: BoxFit.cover,
        ),
      ),
      const SizedBox(width: 10),
      const Expanded(
        child: Text(
          'Hindu Business Network',
          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
        ),
      ),
    ],
  );
  Widget heading(String title) => Text(
    title,
    style: const TextStyle(
      fontSize: 32,
      fontWeight: FontWeight.w800,
      height: 1.12,
      letterSpacing: -1,
    ),
  );
  Widget message(String text, {bool danger = false}) => Padding(
    padding: const EdgeInsets.only(bottom: 18),
    child: Semantics(
      liveRegion: true,
      child: Text(
        text,
        style: TextStyle(
          color: danger ? Theme.of(context).colorScheme.error : Colors.black87,
          height: 1.45,
        ),
      ),
    ),
  );
  List<Widget> intro() {
    const pages = [
      (
        Icons.storefront_outlined,
        'Meet your business community',
        'Discover members by city and trade, from local studios to growing businesses.',
        Color(0xffa3380b),
      ),
      (
        Icons.forum_outlined,
        'Start a conversation',
        'Share your work, ask for recommendations and learn from other members.',
        Color(0xff175249),
      ),
      (
        Icons.bookmarks_outlined,
        'Keep good ideas close',
        'Save posts to revisit when you’re ready to take the next step.',
        Color(0xff473f72),
      ),
    ];
    final item = pages[slide];
    return [
      logo,
      const SizedBox(height: 32),
      AnimatedContainer(
        duration: const Duration(milliseconds: 260),
        height: 220,
        decoration: BoxDecoration(
          color: item.$4,
          borderRadius: BorderRadius.circular(34),
        ),
        clipBehavior: Clip.antiAlias,
        child: Stack(
          alignment: Alignment.center,
          children: [
            for (final d in [156.0, 244.0, 330.0])
              Container(
                width: d,
                height: d,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: Colors.white24),
                ),
              ),
            Icon(item.$1, size: 92, color: Colors.white),
          ],
        ),
      ),
      const SizedBox(height: 24),
      Row(
        children: [
          for (int i = 0; i < 3; i++)
            AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              height: 6,
              width: i == slide ? 30 : 8,
              margin: const EdgeInsets.only(right: 5),
              decoration: BoxDecoration(
                color: i == slide ? item.$4 : Colors.black12,
                borderRadius: BorderRadius.circular(6),
              ),
            ),
        ],
      ),
      const SizedBox(height: 20),
      heading(item.$2),
      const SizedBox(height: 12),
      message(item.$3),
      if (error.isNotEmpty) message(error, danger: true),
      button(slide == 2 ? 'Create account' : 'Next', () {
        if (slide == 2) {
          begin(StepId.register);
        } else {
          setState(() => slide++);
        }
      }),
      link('Already a member? Sign in', () => begin(StepId.login)),
    ];
  }

  List<Widget> content() {
    if (page == StepId.welcome) return intro();
    if (page == StepId.loading) {
      return [
        logo,
        const SizedBox(height: 36),
        const LinearProgressIndicator(),
        const SizedBox(height: 16),
        const Text('Checking your session…'),
      ];
    }
    if (page == StepId.failed) {
      return [
        logo,
        const SizedBox(height: 32),
        heading('Session check paused'),
        const SizedBox(height: 18),
        message(error, danger: true),
        button('Retry', () => run(restore)),
        link('Sign out', logout),
      ];
    }
    final (title, subtitle, action) = switch (page) {
      StepId.login => (
        'Welcome back',
        'Sign in to your member account.',
        'Sign in',
      ),
      StepId.register => (
        'Create account',
        'Tell us about yourself. We’ll send a verification code to your email.',
        'Create account',
      ),
      StepId.verify => (
        'Verify your email',
        'Enter the six-digit code sent to your inbox.',
        'Verify and sign in',
      ),
      StepId.forgot => (
        'Forgot password?',
        'Enter your account email to request a reset code.',
        'Send reset code',
      ),
      _ => (
        'Reset password',
        'Enter your email code and choose a new password.',
        'Update password',
      ),
    };
    final signup = page == StepId.register,
        reset = page == StepId.reset,
        login = page == StepId.login;
    return [
      logo,
      const SizedBox(height: 32),
      heading(title),
      const SizedBox(height: 10),
      message(subtitle),
      if (notice.isNotEmpty) message(notice),
      Form(
        key: form,
        autovalidateMode: AutovalidateMode.onUnfocus,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            input('email', 'Email address', hint: 'you@example.com'),
            if (signup)
              for (final entry in labels.entries)
                input(
                  entry.key,
                  entry.value,
                  hint: entry.key == 'phone' ? '+91 98765 43210' : null,
                ),
            if (reset || page == StepId.verify)
              input('code', 'Verification code', hint: '000000'),
            if (login || signup || reset)
              input(
                'password',
                reset ? 'New password' : 'Password',
                hint: login ? 'Enter your password' : '12–128 characters',
              ),
            if (reset || signup) input('confirm', 'Confirm password'),
            if (signup) ...[
              Wrap(
                children: [
                  legal('Terms of service', 'terms-of-service'),
                  legal('Privacy policy', 'privacy-policy'),
                ],
              ),
              FormField<bool>(
                validator: (_) =>
                    accepted ? null : 'Accept the terms to continue.',
                builder: (state) => Column(
                  children: [
                    CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      controlAffinity: ListTileControlAffinity.leading,
                      title: const Text(
                        'I agree to the terms and privacy policy.',
                      ),
                      value: accepted,
                      onChanged: busy
                          ? null
                          : (v) {
                              accepted = v ?? false;
                              state.didChange(accepted);
                            },
                    ),
                    if (state.hasError) message(state.errorText!, danger: true),
                  ],
                ),
              ),
            ],
            if (error.isNotEmpty) message(error, danger: true),
            button(action, () => submit()),
            if (login) ...[
              link('Forgot password?', () => go(StepId.forgot)),
              link('Create account', () => go(StepId.register)),
              link('Verify email', () => go(StepId.verify)),
            ],
            if (page == StepId.forgot)
              link('I have a reset code', () => go(StepId.reset)),
            if (reset || page == StepId.verify)
              TextButton(
                onPressed: seconds > 0 || busy
                    ? null
                    : () => submit(resend: true),
                child: Text(
                  seconds > 0 ? 'Resend in ${seconds}s' : 'Resend code',
                ),
              ),
            if (!login) link('Back to sign in', () => go(StepId.login)),
          ],
        ),
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    if (page == StepId.home) return widget.home(email, logout, session);
    final back =
        [
          StepId.verify,
          StepId.register,
          StepId.forgot,
          StepId.reset,
        ].contains(page) ||
        page == StepId.welcome && slide > 0;
    return PopScope(
      canPop: !busy && !back,
      onPopInvokedWithResult: (done, _) {
        if (!done && !busy && back) {
          if (page == StepId.welcome) {
            setState(() => slide--);
          } else {
            go(StepId.login);
          }
        }
      },
      child: Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              key: ValueKey(page),
              padding: const EdgeInsets.all(24),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: content(),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
