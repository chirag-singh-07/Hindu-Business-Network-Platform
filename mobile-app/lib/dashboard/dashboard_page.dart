import 'dart:math' as math;
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';

enum DashboardAction {
  feed,
  find,
  post,
  chats,
  profile,
  notifications,
  connections,
  referrals,
  requirements,
  leads,
  networking,
  groups,
  education,
  membership,
  saved,
  myPosts,
  followers,
  following,
  settings,
  deleteAccount,
}

typedef DashboardFetch = Future<Json> Function(String path);

class DashboardPage extends StatefulWidget {
  const DashboardPage({
    super.key,
    required this.session,
    required this.onAction,
    this.fetch,
  });

  final Session session;
  final ValueChanged<DashboardAction> onAction;
  final DashboardFetch? fetch;

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  static const paths = <String>[
    'business-leads/stats',
    'networking/stats',
    'education/progress',
    'city-groups/me/rsvps',
    'notifications/inbox?limit=20',
    'referrals/me',
    'membership/me',
  ];
  final values = <String, Json?>{};
  bool loading = true;
  int requestVersion = 0;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    final version = ++requestVersion;
    setState(() => loading = true);
    final fetch = widget.fetch ?? widget.session.get;
    final results = await Future.wait(
      paths.map((path) async {
        try {
          return await fetch(path);
        } on Object {
          return null;
        }
      }),
    );
    if (!mounted || version != requestVersion) return;
    setState(() {
      for (var index = 0; index < paths.length; index++) {
        values[paths[index]] = results[index];
      }
      loading = false;
    });
  }

  Json? get leads => values[paths[0]];
  Json? get network => values[paths[1]];
  Json? get learning => values[paths[2]];
  Json? get events => values[paths[3]];
  Json? get notices => values[paths[4]];
  Json? get referrals => values[paths[5]];
  Json? get membership => values[paths[6]];
  int? count(Json? source, String key) =>
      source?[key] is int ? source![key] as int : null;
  String display(int? value) => value?.toString() ?? '—';

  List<Json> get upcoming {
    final rows =
        (events?['items'] as List?)?.whereType<Json>() ??
        const Iterable<Json>.empty();
    final now = DateTime.now();
    final next = rows.where((row) {
      final event = row['event'];
      if (event is! Json || event['status'] != 'published') return false;
      final start = DateTime.tryParse(event['startsAt'] as String? ?? '');
      return start != null && start.isAfter(now);
    }).toList();
    next.sort(
      (a, b) => DateTime.parse(
        (a['event'] as Json)['startsAt'] as String,
      ).compareTo(DateTime.parse((b['event'] as Json)['startsAt'] as String)),
    );
    return next.take(2).toList();
  }

  int? get unread {
    final items = notices?['items'];
    if (items is! List) return null;
    return items.where((item) => item is Json && item['seen'] == false).length;
  }

  Widget sectionTitle(String title, {String? detail}) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(top: 26, bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: theme.textTheme.titleLarge?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          if (detail != null) ...[
            const SizedBox(height: 3),
            Text(detail, style: theme.textTheme.bodyMedium),
          ],
        ],
      ),
    );
  }

  Widget metric(String label, int? value, IconData icon, {String? detail}) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return GroupSurface(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: colors.primary, size: 22),
          const SizedBox(height: 14),
          Text(
            display(value),
            style: theme.textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w800,
              letterSpacing: -.8,
            ),
          ),
          const SizedBox(height: 2),
          Text(label, style: theme.textTheme.labelLarge),
          if (detail != null)
            Text(
              detail,
              style: theme.textTheme.bodySmall?.copyWith(
                color: colors.onSurfaceVariant,
              ),
            ),
        ],
      ),
    );
  }

  Widget action(
    DashboardAction target,
    String title,
    IconData icon, {
    String? detail,
  }) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return Semantics(
      button: true,
      child: InkWell(
        onTap: () => widget.onAction(target),
        borderRadius: BorderRadius.circular(22),
        child: GroupSurface(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          child: Row(
            children: [
              CircleAvatar(
                radius: 19,
                backgroundColor: colors.primaryContainer,
                child: Icon(icon, color: colors.primary, size: 20),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelLarge,
                    ),
                    if (detail != null)
                      Text(
                        detail,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.bodySmall,
                      ),
                  ],
                ),
              ),
              Icon(
                CupertinoIcons.chevron_right,
                size: 14,
                color: colors.onSurfaceVariant,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget chart() {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    if (leads == null || network == null) {
      return MemberStatus(
        'Activity chart unavailable',
        icon: CupertinoIcons.chart_bar,
        retry: load,
      );
    }
    final rows = <(String, int, Color)>[
      ('Leads sent', count(leads, 'sent') ?? 0, colors.primary),
      ('Leads received', count(leads, 'received') ?? 0, colors.tertiary),
      (
        'Meetings',
        count(network, 'confirmedMeetings') ?? 0,
        colors.primary.withValues(alpha: .7),
      ),
      (
        'Closed business',
        count(network, 'confirmedDeals') ?? 0,
        colors.tertiary.withValues(alpha: .7),
      ),
    ];
    final maxValue = math.max(1, rows.map((row) => row.$2).reduce(math.max));
    return GroupSurface(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Network activity',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 3),
          Text('Independent all-time counts', style: theme.textTheme.bodySmall),
          const SizedBox(height: 18),
          for (final row in rows) ...[
            Semantics(
              label: '${row.$1}: ${row.$2}',
              child: Row(
                children: [
                  SizedBox(
                    width: 104,
                    child: Text(row.$1, style: theme.textTheme.bodySmall),
                  ),
                  Expanded(
                    child: LayoutBuilder(
                      builder: (context, bounds) => Stack(
                        children: [
                          Container(
                            height: 12,
                            decoration: BoxDecoration(
                              color: colors.primaryContainer.withValues(
                                alpha: .55,
                              ),
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                          AnimatedContainer(
                            duration: MediaQuery.disableAnimationsOf(context)
                                ? Duration.zero
                                : HbnTheme.slide,
                            width: bounds.maxWidth * row.$2 / maxValue,
                            height: 12,
                            decoration: BoxDecoration(
                              color: row.$3,
                              borderRadius: BorderRadius.circular(8),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 9),
                  SizedBox(
                    width: 24,
                    child: Text(
                      '${row.$2}',
                      textAlign: TextAlign.end,
                      style: theme.textTheme.labelMedium,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
          ],
        ],
      ),
    );
  }

  Widget leadOutcome() {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final received = count(leads, 'received');
    final won = count(leads, 'wonReported');
    return GroupSurface(
      padding: const EdgeInsets.all(18),
      child: Row(
        children: [
          SizedBox.square(
            dimension: 72,
            child: Stack(
              alignment: Alignment.center,
              children: [
                SizedBox.square(
                  dimension: 72,
                  child: CircularProgressIndicator(
                    value: received == null || received == 0 || won == null
                        ? 0
                        : (won / received).clamp(0, 1).toDouble(),
                    strokeWidth: 8,
                    strokeCap: StrokeCap.round,
                    backgroundColor: colors.primaryContainer,
                  ),
                ),
                Text(
                  received == null || won == null ? '—' : '$won/$received',
                  style: theme.textTheme.labelLarge,
                ),
              ],
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Lead outcomes',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  'Won reports from leads you received',
                  style: theme.textTheme.bodySmall,
                ),
                const SizedBox(height: 4),
                Text(
                  'Member reported, not verified revenue',
                  style: theme.textTheme.bodySmall?.copyWith(
                    color: colors.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final width = MediaQuery.sizeOf(context).width;
    final gap = width < 365 ? 10.0 : 12.0;
    return RefreshIndicator.adaptive(
      onRefresh: load,
      child: ListView(
        padding: EdgeInsets.fromLTRB(
          HbnTheme.gutter(width),
          8,
          HbnTheme.gutter(width),
          28,
        ),
        children: [
          Text(
            'YOUR SPACE',
            style: theme.textTheme.labelSmall?.copyWith(
              color: colors.primary,
              fontWeight: FontWeight.w800,
              letterSpacing: 1.4,
            ),
          ),
          const SizedBox(height: 5),
          Text('Good to see you.', style: theme.textTheme.headlineLarge),
          const SizedBox(height: 5),
          Text(
            'Your HBN activity, all in one place.',
            style: theme.textTheme.bodyLarge,
          ),
          const SizedBox(height: 18),
          GroupSurface(
            padding: const EdgeInsets.all(18),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 22,
                  backgroundColor: colors.primaryContainer,
                  child: Icon(
                    CupertinoIcons.person_2_fill,
                    color: colors.primary,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Your membership', style: theme.textTheme.bodySmall),
                      Text(
                        membership == null
                            ? loading
                                  ? 'Loading membership'
                                  : 'Membership unavailable'
                            : membership!['tier'] == 'premium'
                            ? 'Premium member'
                            : 'Free member',
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ),
                TextButton(
                  onPressed: () => widget.onAction(DashboardAction.membership),
                  child: const Text('View'),
                ),
              ],
            ),
          ),
          if (loading && values.isEmpty) ...[
            const SizedBox(height: 18),
            const Skeleton(LoadingShape.details),
          ] else ...[
            if (values.values.every((value) => value == null))
              MemberStatus(
                'Couldn’t load your dashboard',
                icon: CupertinoIcons.wifi_slash,
                detail: 'Your shortcuts are still available.',
                retry: load,
              ),
            sectionTitle(
              'At a glance',
              detail: 'Live figures from your account',
            ),
            LayoutBuilder(
              builder: (context, bounds) {
                final itemWidth = (bounds.maxWidth - gap) / 2;
                return Wrap(
                  spacing: gap,
                  runSpacing: gap,
                  children: [
                    SizedBox(
                      width: itemWidth,
                      child: metric(
                        'Leads received',
                        count(leads, 'received'),
                        CupertinoIcons.arrow_down_left,
                      ),
                    ),
                    SizedBox(
                      width: itemWidth,
                      child: metric(
                        'Meetings',
                        count(network, 'confirmedMeetings'),
                        CupertinoIcons.person_2,
                      ),
                    ),
                    SizedBox(
                      width: itemWidth,
                      child: metric(
                        'Closed business',
                        count(network, 'confirmedDeals'),
                        CupertinoIcons.checkmark_seal,
                      ),
                    ),
                    SizedBox(
                      width: itemWidth,
                      child: metric(
                        'Learning credits',
                        count(learning, 'credits'),
                        CupertinoIcons.book,
                      ),
                    ),
                  ],
                );
              },
            ),
            sectionTitle('The bigger picture'),
            chart(),
            const SizedBox(height: 12),
            leadOutcome(),
            sectionTitle('Coming up', detail: 'Your registered city events'),
            if (events == null)
              MemberStatus(
                'Events unavailable',
                icon: CupertinoIcons.calendar,
                retry: load,
              )
            else if (upcoming.isEmpty)
              GroupSurface(
                padding: const EdgeInsets.all(18),
                child: Text(
                  'No upcoming registrations. Explore city groups to find an event.',
                  style: theme.textTheme.bodyMedium,
                ),
              )
            else
              for (final row in upcoming) ...[
                GroupSurface(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Icon(CupertinoIcons.calendar, color: colors.primary),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              (row['event'] as Json)['title'] as String,
                              style: theme.textTheme.labelLarge,
                            ),
                            Text(
                              MaterialLocalizations.of(
                                context,
                              ).formatMediumDate(
                                DateTime.parse(
                                  (row['event'] as Json)['startsAt'] as String,
                                ).toLocal(),
                              ),
                              style: theme.textTheme.bodySmall,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 9),
              ],
          ],
          sectionTitle('Quick actions'),
          LayoutBuilder(
            builder: (context, bounds) {
              final itemWidth = (bounds.maxWidth - gap) / 2;
              return Wrap(
                spacing: gap,
                runSpacing: gap,
                children: [
                  SizedBox(
                    width: itemWidth,
                    child: action(
                      DashboardAction.post,
                      'Create post',
                      CupertinoIcons.plus_circle,
                    ),
                  ),
                  SizedBox(
                    width: itemWidth,
                    child: action(
                      DashboardAction.find,
                      'Find members',
                      CupertinoIcons.search,
                    ),
                  ),
                  SizedBox(
                    width: itemWidth,
                    child: action(
                      DashboardAction.leads,
                      'Business leads',
                      CupertinoIcons.briefcase,
                    ),
                  ),
                  SizedBox(
                    width: itemWidth,
                    child: action(
                      DashboardAction.groups,
                      'City events',
                      CupertinoIcons.calendar,
                    ),
                  ),
                ],
              );
            },
          ),
          sectionTitle(
            'Your tools',
            detail: 'Open any part of your HBN workspace',
          ),
          action(DashboardAction.feed, 'Feed', CupertinoIcons.house),
          const SizedBox(height: 9),
          action(DashboardAction.chats, 'Chats', CupertinoIcons.chat_bubble_2),
          const SizedBox(height: 9),
          action(
            DashboardAction.profile,
            'My profile',
            CupertinoIcons.person_crop_circle,
          ),
          const SizedBox(height: 9),
          action(
            DashboardAction.notifications,
            'Notifications',
            CupertinoIcons.bell,
            detail: unread == null
                ? 'Latest activity'
                : '${display(unread)} new in recent activity',
          ),
          const SizedBox(height: 9),
          action(
            DashboardAction.connections,
            'Connections',
            CupertinoIcons.person_2,
          ),
          const SizedBox(height: 9),
          action(
            DashboardAction.referrals,
            'Invite businesses',
            CupertinoIcons.gift,
            detail: referrals == null
                ? null
                : '${display(count(referrals, 'verifiedRegistrations'))} verified registrations',
          ),
          const SizedBox(height: 9),
          action(
            DashboardAction.requirements,
            'Business requirements',
            CupertinoIcons.doc_text,
          ),
          const SizedBox(height: 9),
          action(
            DashboardAction.networking,
            'Networking activity',
            CupertinoIcons.chart_bar,
          ),
          const SizedBox(height: 9),
          action(
            DashboardAction.education,
            'Learning & credits',
            CupertinoIcons.book,
          ),
          const SizedBox(height: 9),
          action(DashboardAction.saved, 'Saved posts', CupertinoIcons.bookmark),
          const SizedBox(height: 9),
          action(
            DashboardAction.myPosts,
            'My posts',
            CupertinoIcons.square_grid_2x2,
          ),
          const SizedBox(height: 9),
          action(
            DashboardAction.followers,
            'Followers',
            CupertinoIcons.person_2_fill,
          ),
          const SizedBox(height: 9),
          action(
            DashboardAction.following,
            'Following',
            CupertinoIcons.person_add,
          ),
          const SizedBox(height: 9),
          action(DashboardAction.settings, 'Settings', CupertinoIcons.gear),
          const SizedBox(height: 9),
          action(
            DashboardAction.deleteAccount,
            'Account deletion',
            CupertinoIcons.trash,
          ),
        ],
      ),
    );
  }
}
