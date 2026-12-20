import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';
import 'billing_page.dart';

class AccountInfo extends StatefulWidget {
  const AccountInfo(this.session, {required this.membership, super.key});
  final Session session;
  final bool membership;
  @override
  State<AccountInfo> createState() => _AccountInfoState();
}

class _AccountInfoState extends State<AccountInfo> {
  Json? data;
  Json? catalog;
  bool error = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    setState(() {
      data = null;
      catalog = null;
      error = false;
    });
    try {
      data = await widget.session.get(
        widget.membership ? 'membership/me' : 'notifications',
      );
      if (widget.membership) {
        catalog = await widget.session.get('commerce/catalog');
      }
    } catch (_) {
      error = true;
    } finally {
      if (mounted) setState(() {});
    }
  }

  @override
  Widget build(BuildContext context) {
    final title = widget.membership ? 'Membership' : 'Notifications';
    final theme = Theme.of(context);
    final values = data;
    Widget line(IconData icon, String name, String value) => ListTile(
      leading: Icon(icon, color: theme.colorScheme.primary),
      title: Text(name),
      subtitle: Text(value, style: theme.textTheme.titleMedium),
    );
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 590),
            child: RefreshIndicator.adaptive(
              onRefresh: load,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(18),
                children: [
                  if (error)
                    MemberStatus(
                      'Couldn’t load ${title.toLowerCase()}',
                      icon: CupertinoIcons.wifi_slash,
                      retry: load,
                    )
                  else if (values == null)
                    const Skeleton(LoadingShape.details)
                  else
                    GroupSurface(
                      child: Column(
                        children: widget.membership
                            ? [
                                line(
                                  CupertinoIcons.star,
                                  'Membership tier',
                                  values['tier'] == 'premium'
                                      ? 'Premium'
                                      : 'Free',
                                ),
                                if (values['subscriptionStatus'] != null)
                                  line(
                                    CupertinoIcons.creditcard,
                                    'Subscription',
                                    values['subscriptionStatus'],
                                  ),
                                line(
                                  CupertinoIcons.chat_bubble_2,
                                  'Direct messages',
                                  (values['entitlements'] as List? ?? [])
                                          .contains('chat.send')
                                      ? 'Included'
                                      : 'Unavailable on this plan',
                                ),
                                if (DateTime.tryParse(
                                      values['currentPeriodEnd'] ?? '',
                                    )
                                    case final DateTime end)
                                  line(
                                    CupertinoIcons.calendar,
                                    'Current period ends',
                                    MaterialLocalizations.of(
                                      context,
                                    ).formatMediumDate(end.toLocal()),
                                  ),
                              ]
                            : [
                                line(
                                  CupertinoIcons.person_2,
                                  'Pending connection requests',
                                  '${values['pendingRequests'] ?? 0}',
                                ),
                                line(
                                  CupertinoIcons.chat_bubble_2,
                                  'Unread messages in recent chats',
                                  '${(values['conversations'] as List? ?? []).fold<int>(0, (n, item) => n + (item['unread'] as int? ?? 0))}',
                                ),
                                line(
                                  CupertinoIcons.star,
                                  'Reviews received',
                                  '${values['receivedReviews'] ?? 0}',
                                ),
                              ],
                      ),
                    ),
                  if (widget.membership && catalog != null) ...[
                    const SizedBox(height: 18),
                    GroupSurface(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Paid membership',
                            style: theme.textTheme.titleLarge,
                          ),
                          const SizedBox(height: 8),
                          for (final plan in catalog!['plans'] as List)
                            Padding(
                              padding: const EdgeInsets.only(top: 8),
                              child: Text(
                                '${plan['interval']}: ₹${(plan['subtotalMinor'] as num) / 100} before tax · ₹${(plan['totalMinor'] as num) / 100} total',
                              ),
                            ),
                          const SizedBox(height: 12),
                          Text(
                            catalog!['checkoutAvailable'] == true
                                ? 'Secure checkout is available in the app.'
                                : 'Paid checkout is not available yet.',
                          ),
                          const SizedBox(height: 10),
                          OutlinedButton(onPressed: () async {
                            await Navigator.push(context, CupertinoPageRoute<void>(builder: (_) => BillingPage(widget.session)));
                            if (mounted) load();
                          }, child: const Text('Plans & payments')),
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
