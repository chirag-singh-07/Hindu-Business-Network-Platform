import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import 'session.dart';
import 'market_art.dart';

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
                letterSpacing: 8,
                fontSize: 23,
                fontWeight: FontWeight.w700,
              )
            : null,
        decoration: InputDecoration(
          labelText: label,
          prefixIcon: Icon(icons[name], size: 20),
          floatingLabelBehavior: FloatingLabelBehavior.always,
          fillColor: Colors.white,
          filled: true,
          contentPadding: const EdgeInsets.symmetric(
            vertical: 20,
            horizontal: 14,
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: const BorderSide(color: Color(0xffe6dace)),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: const BorderSide(color: spice, width: 1.7),
          ),
          errorBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(16),
            borderSide: BorderSide(color: Theme.of(context).colorScheme.error),
          ),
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
  };
  static const icons = {
    'firstName': Icons.person_outline_rounded,
    'lastName': Icons.person_outline_rounded,
    'email': Icons.alternate_email_rounded,
    'phone': Icons.phone_outlined,
    'countryCode': Icons.public,
    'postalCode': Icons.pin_drop_outlined,
    'addressLine1': Icons.home_outlined,
    'city': Icons.location_city_rounded,
    'state': Icons.map_outlined,
    'password': Icons.lock_outline_rounded,
    'confirm': Icons.lock_outline_rounded,
    'code': Icons.password_rounded,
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

  Widget button(String title, VoidCallback action) => DecoratedBox(
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(18),
      boxShadow: [
        if (!busy)
          const BoxShadow(
            color: Color(0x33c34a12),
            offset: Offset(0, 7),
            blurRadius: 16,
          ),
      ],
    ),
    child: FilledButton(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(58),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
        backgroundColor: Colors.transparent,
        disabledBackgroundColor: Colors.transparent,
        foregroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        backgroundBuilder: (context, states, child) => Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            gradient: LinearGradient(
              colors: busy
                  ? const [Color(0xffb96440), Color(0xffb96440)]
                  : const [Color(0xffd14b0e), Color(0xffaf2f04)],
            ),
          ),
          child: child,
        ),
      ),
      onPressed: busy ? null : action,
      child: busy
          ? const SizedBox.square(
              dimension: 23,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: Colors.white,
              ),
            )
          : Row(
              children: [
                const SizedBox(width: 30),
                Expanded(
                  child: Text(
                    title,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const CircleAvatar(
                  radius: 15,
                  backgroundColor: Color(0x30ffffff),
                  child: Icon(
                    Icons.arrow_forward_rounded,
                    size: 19,
                    color: Colors.white,
                  ),
                ),
              ],
            ),
    ),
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
          width: 42,
          height: 42,
          fit: BoxFit.cover,
        ),
      ),
      const SizedBox(width: 10),
      const Expanded(
        child: Text(
          'Hindu Business\nNetwork',
          style: TextStyle(
            color: ink,
            height: 1.1,
            fontSize: 16,
            letterSpacing: -.4,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
      if (page == StepId.login)
        IconButton(
          tooltip: 'View introduction',
          onPressed: busy
              ? null
              : () {
                  slide = 0;
                  go(StepId.welcome);
                },
          icon: const Icon(Icons.help_outline_rounded, color: spice),
        ),
      if (page == StepId.welcome && slide < 2)
        link('Skip', () => begin(StepId.login)),
    ],
  );
  Widget heading(String title) => Text(
    title,
    style: const TextStyle(
      fontSize: 33,
      fontWeight: FontWeight.w800,
      color: ink,
      height: 1.12,
      letterSpacing: -1.1,
    ),
  );
  Widget message(String text, {bool danger = false}) => Padding(
    padding: const EdgeInsets.only(bottom: 18),
    child: Semantics(
      liveRegion: danger,
      child: Text(
        text,
        style: TextStyle(
          fontSize: 15,
          color: danger ? const Color(0xffad2016) : const Color(0xff695d55),
          height: 1.46,
        ),
      ),
    ),
  );
  Widget get progress => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Row(
        children: [
          IconButton(
            tooltip: 'Previous step',
            onPressed: busy ? null : back,
            style: IconButton.styleFrom(backgroundColor: Colors.white),
            icon: const Icon(Icons.arrow_back_rounded),
          ),
          const SizedBox(width: 10),
          const Expanded(
            child: Text(
              'Create account',
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
            ),
          ),
          Text(
            'Step ${step + 1} of 4',
            style: const TextStyle(fontWeight: FontWeight.w700, color: spice),
          ),
        ],
      ),
      const SizedBox(height: 14),
      Row(
        children: [
          for (int i = 0; i < 4; i++)
            Expanded(
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 220),
                height: 5,
                margin: EdgeInsets.only(right: i == 3 ? 0 : 6),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(4),
                  color: i <= step ? spice : const Color(0xffeadfd3),
                ),
              ),
            ),
        ],
      ),
    ],
  );
  List<Widget> intro() {
    const pages = [
      (
        'Find your business community.',
        'Meet members by name and discover what they do, from neighbourhood shops to growing studios.',
      ),
      (
        'Start a conversation.',
        'Post a photo of your latest work, ask for advice or share a recommendation.',
      ),
      (
        'Save what inspires you.',
        'Bookmark a post to keep it handy while you explore the network.',
      ),
    ];
    final item = pages[slide];
    return [
      logo,
      const SizedBox(height: 26),
      GestureDetector(
        onHorizontalDragEnd: (d) {
          if (busy) return;
          final speed = d.primaryVelocity ?? 0;
          if (speed < -80 && slide < 2) setState(() => slide++);
          if (speed > 80 && slide > 0) setState(() => slide--);
        },
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 300),
          child: MarketArt(slide, key: ValueKey(slide)),
        ),
      ),
      const SizedBox(height: 24),
      Row(
        children: [
          for (int i = 0; i < 3; i++)
            AnimatedContainer(
              duration: const Duration(milliseconds: 230),
              height: 6,
              width: i == slide ? 32 : 7,
              margin: const EdgeInsets.only(right: 6),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(6),
                color: i == slide ? spice : const Color(0xffdecabb),
              ),
            ),
          const Spacer(),
          Text(
            '0${slide + 1}  /  03',
            style: const TextStyle(
              color: spice,
              fontWeight: FontWeight.w700,
              letterSpacing: 1,
            ),
          ),
        ],
      ),
      const SizedBox(height: 18),
      heading(item.$1),
      const SizedBox(height: 12),
      message(item.$2),
      if (error.isNotEmpty) message(error, danger: true),
      const SizedBox(height: 10),
      button(slide == 2 ? 'Create account' : 'Next', () {
        if (slide == 2) {
          begin(StepId.register);
        } else {
          setState(() => slide++);
        }
      }),
      const SizedBox(height: 8),
      link('Already a member? Sign in', () => begin(StepId.login)),
    ];
  }

  List<Widget> content() {
    if (page == StepId.welcome) return intro();
    if (page == StepId.loading) {
      return [
        logo,
        const SizedBox(height: 36),
        const LinearProgressIndicator(
          minHeight: 5,
          borderRadius: BorderRadius.all(Radius.circular(4)),
          color: spice,
          backgroundColor: Color(0xffffe2cb),
        ),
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
        const [
          'Your details',
          'Contact details',
          'Your address',
          'Secure your account',
        ][step],
        const [
          'Enter your name and the email you’ll use to sign in.',
          'Include your calling code and two-letter country code.',
          'Enter your street address, city and state.',
          'Choose a password with 12–128 characters. We’ll email you a verification code.',
        ][step],
        step == 3 ? 'Create account' : 'Continue',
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
      if (signup) progress else logo,
      const SizedBox(height: 28),
      if (!signup) ...[
        Align(
          alignment: Alignment.centerLeft,
          child: CircleAvatar(
            radius: 28,
            backgroundColor: const Color(0xffffe5ce),
            foregroundColor: spice,
            child: Icon(
              login
                  ? Icons.lock_open_rounded
                  : page == StepId.verify
                  ? Icons.mark_email_read_outlined
                  : Icons.key_rounded,
              size: 27,
            ),
          ),
        ),
        const SizedBox(height: 18),
      ],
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
            if (signup)
              for (final name in groups[step])
                input(
                  name,
                  labels[name] ??
                      const {
                        'email': 'Email address',
                        'password': 'Password',
                        'confirm': 'Confirm password',
                      }[name]!,
                  hint: hints[name],
                )
            else ...[
              input('email', 'Email address', hint: 'you@example.com'),
              if (reset || page == StepId.verify)
                input('code', 'Verification code', hint: '000000'),
              if (login || reset)
                input(
                  'password',
                  reset ? 'New password' : 'Password',
                  hint: login ? 'Enter your password' : '12–128 characters',
                ),
              if (reset) input('confirm', 'Confirm password'),
            ],
            if (login)
              Align(
                alignment: Alignment.centerRight,
                child: link('Forgot password?', () => go(StepId.forgot)),
              ),
            if (signup && step == 3) ...[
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
                      value: state.value ?? accepted,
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
            const SizedBox(height: 12),
            button(action, () => submit()),
            const SizedBox(height: 14),
            if (login) ...[
              OutlinedButton(
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size.fromHeight(54),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(18),
                  ),
                  side: const BorderSide(color: Color(0xffe8c1a6)),
                ),
                onPressed: busy ? null : () => go(StepId.register),
                child: const Text('Create account'),
              ),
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
      child: Scaffold(
        backgroundColor: cream,
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              key: ValueKey((page, step, slide)),
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: TweenAnimationBuilder<double>(
                  duration: Duration(
                    milliseconds: MediaQuery.disableAnimationsOf(context)
                        ? 0
                        : 250,
                  ),
                  tween: Tween(begin: 0, end: 1),
                  builder: (_, v, child) => Transform.translate(
                    offset: Offset(0, 12 * (1 - v)),
                    child: Opacity(opacity: v, child: child),
                  ),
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
      ),
    );
  }
}
