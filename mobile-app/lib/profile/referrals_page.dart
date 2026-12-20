import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';

class ReferralsPage extends StatefulWidget {
  const ReferralsPage(this.session, {super.key});
  final Session session;

  @override
  State<ReferralsPage> createState() => _ReferralsPageState();
}

class _ReferralsPageState extends State<ReferralsPage> {
  Json? data;
  bool failed = false;
  bool sharing = false;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    setState(() {
      data = null;
      failed = false;
    });
    try {
      final result = await widget.session.get('referrals/me');
      if (result['referralCode'] is! String ||
          !RegExp(r'^[A-Fa-f0-9]{20}$').hasMatch(result['referralCode']) ||
          result['verifiedRegistrations'] is! int ||
          result['verifiedRegistrations'] < 0) {
        throw const Problem('Referral details unavailable.');
      }
      if (mounted) setState(() => data = result);
    } catch (_) {
      if (mounted) setState(() => failed = true);
    }
  }

  Uri get link => Uri.https('members.hindubusinessnetwork.in', '/register', {
    'ref': data!['referralCode'] as String,
  });

  void notice(String text) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  Future<void> share({required bool whatsapp}) async {
    if (data == null || sharing) return;
    setState(() => sharing = true);
    try {
      if (whatsapp) {
        final opened = await launchUrl(
          Uri.https('wa.me', '/', {
            'text': 'Join Hindu Business Network with my referral link: $link',
          }),
          mode: LaunchMode.externalApplication,
        );
        if (!opened) notice('Could not open WhatsApp. Copy the link instead.');
      } else {
        await Clipboard.setData(ClipboardData(text: link.toString()));
        notice('Referral link copied');
      }
    } catch (_) {
      notice('Could not share. Select and copy the link below.');
    } finally {
      if (mounted) setState(() => sharing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final values = data;
    return Scaffold(
      appBar: AppBar(title: const Text('Invite businesses')),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 600),
            child: RefreshIndicator.adaptive(
              onRefresh: load,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(20),
                children: [
                  if (failed)
                    MemberStatus(
                      'Could not load your referrals',
                      detail: 'Check your connection and try again.',
                      icon: CupertinoIcons.wifi_slash,
                      retry: load,
                    )
                  else if (values == null)
                    const Skeleton(LoadingShape.details)
                  else ...[
                    GroupSurface(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Icon(
                            CupertinoIcons.gift,
                            size: 36,
                            color: theme.colorScheme.primary,
                          ),
                          const SizedBox(height: 16),
                          Text(
                            'Grow your business network',
                            style: theme.textTheme.headlineSmall,
                          ),
                          const SizedBox(height: 8),
                          const Text(
                            'Invite a business owner to join HBN for free. '
                            'Your direct referrals count after email verification.',
                          ),
                          const SizedBox(height: 24),
                          Text(
                            'Your referral code',
                            style: theme.textTheme.labelLarge,
                          ),
                          const SizedBox(height: 8),
                          SelectableText(
                            values['referralCode'] as String,
                            style: theme.textTheme.titleMedium,
                          ),
                          const SizedBox(height: 16),
                          FilledButton.icon(
                            onPressed: sharing
                                ? null
                                : () => share(whatsapp: true),
                            icon: const Icon(CupertinoIcons.chat_bubble),
                            label: const Text('Share on WhatsApp'),
                          ),
                          const SizedBox(height: 8),
                          OutlinedButton.icon(
                            onPressed: sharing
                                ? null
                                : () => share(whatsapp: false),
                            icon: const Icon(CupertinoIcons.doc_on_doc),
                            label: const Text('Copy referral link'),
                          ),
                          const SizedBox(height: 16),
                          SelectableText(
                            link.toString(),
                            style: theme.textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                    GroupSurface(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Verified direct registrations',
                            style: theme.textTheme.titleMedium,
                          ),
                          const SizedBox(height: 8),
                          Text(
                            '${values['verifiedRegistrations']}',
                            style: theme.textTheme.displaySmall,
                          ),
                          if (values['verifiedRegistrations'] == 0) ...[
                            const SizedBox(height: 8),
                            const Text(
                              'Your first verified referral will appear here.',
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                    GroupSurface(
                      padding: EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Direct referral credits'),
                          const SizedBox(height: 8),
                          Text(
                            '₹${((values['rewards']?['availableMinor'] as num? ?? 0) / 100).toStringAsFixed(0)} available toward your next paid renewal. '
                            '${values['rewards']?['pendingCredits'] ?? 0} awaiting the refund window. '
                            '₹100 is earned after a direct referral’s verified paid membership remains eligible. No cash payouts or multi-level commissions.',
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
