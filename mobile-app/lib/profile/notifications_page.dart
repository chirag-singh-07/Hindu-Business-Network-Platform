import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import '../auth/session.dart';
import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';
import '../network.dart';
import 'connections_page.dart';
import 'reviews_page.dart';
import 'business_leads_page.dart';
import 'city_groups_page.dart';
import 'education_page.dart';
import 'billing_page.dart';

class NotificationsPage extends StatefulWidget {
  const NotificationsPage(this.model, {super.key});

  final Timeline model;

  @override
  State<NotificationsPage> createState() => _NotificationsPageState();
}

class _NotificationsPageState extends State<NotificationsPage> {
  final items = <Json>[];
  Json? preferences;
  String? cursor;
  String? error;
  String? preferenceError;
  bool loading = false;
  bool saving = false;
  int selectedView = 0;
  int revision = 0;

  @override
  void initState() {
    super.initState();
    load();
    loadPreferences();
  }

  Future<void> load({bool more = false}) async {
    if (loading && more) return;
    final request = ++revision;
    setState(() {
      loading = true;
      error = null;
      if (!more) {
        items.clear();
        cursor = null;
      }
    });
    try {
      final query = Uri(
        queryParameters: {
          'limit': '20',
          if (more && cursor != null) 'before': cursor!,
        },
      ).query;
      final page = await widget.model.api.session.get(
        'notifications/inbox?$query',
      );
      if (mounted && revision == request) {
        setState(() {
          items.addAll((page['items'] as List).cast<Json>());
          cursor = page['nextCursor'] as String?;
        });
      }
    } on Problem catch (e) {
      if (mounted && revision == request) setState(() => error = e.message);
    } finally {
      if (mounted && revision == request) setState(() => loading = false);
    }
  }

  Future<void> loadPreferences() async {
    setState(() => preferenceError = null);
    try {
      final result = await widget.model.api.session.get(
        'notifications/preferences',
      );
      if (mounted) setState(() => preferences = result);
    } on Problem catch (e) {
      if (mounted) {
        setState(() => preferenceError = e.message);
      }
    }
  }

  String noticeTitle(Json item) => switch (item['kind']) {
    'connection' => 'New connection request',
    'review' => 'New review',
    'business-lead' => 'New business lead',
    'event-cancelled' => 'Event cancelled',
    'event-reminder' => 'Event coming up',
    'education-approved' => 'Learning credits approved',
    'education-rejected' => 'Learning review changed',
    'membership-renewal-week' => 'Membership renewal',
    'membership-renewal-day' => 'Membership renewal',
    'membership-expired' => 'Membership expired',
    _ => 'New message',
  };

  IconData noticeIcon(Json item) => switch (item['kind']) {
    'connection' => CupertinoIcons.person_add,
    'review' => CupertinoIcons.star,
    'business-lead' => CupertinoIcons.briefcase,
    'event-cancelled' => CupertinoIcons.calendar,
    'event-reminder' => CupertinoIcons.calendar,
    'education-approved' => CupertinoIcons.check_mark_circled,
    'education-rejected' => CupertinoIcons.book,
    'membership-renewal-week' => CupertinoIcons.creditcard,
    'membership-renewal-day' => CupertinoIcons.creditcard,
    'membership-expired' => CupertinoIcons.creditcard,
    _ => CupertinoIcons.chat_bubble,
  };

  String noticeTime(Json item) {
    final created = DateTime.tryParse(item['createdAt'] as String? ?? '');
    if (created == null) return '';
    final elapsed = DateTime.now().difference(created.toLocal());
    if (elapsed.isNegative || elapsed.inMinutes < 1) return 'Now';
    if (elapsed.inMinutes < 60) return '${elapsed.inMinutes}m ago';
    if (elapsed.inHours < 24) return '${elapsed.inHours}h ago';
    if (elapsed.inDays < 7) return '${elapsed.inDays}d ago';
    return MaterialLocalizations.of(context).formatShortDate(created.toLocal());
  }

  Widget noticeTile(Json item) {
    final colors = Theme.of(context).colorScheme;
    final theme = Theme.of(context);
    final unread = item['seen'] != true;
    final detail = item['title'] is String ? item['title'] as String : null;
    return Padding(
      padding: const EdgeInsets.only(bottom: HbnTheme.space12),
      child: Semantics(
        button: true,
        label:
            '${unread ? 'Unread, ' : ''}${noticeTitle(item)}${detail == null ? '' : ', $detail'}',
        child: GroupSurface(
          child: InkWell(
            onTap: () => open(item),
            borderRadius: BorderRadius.circular(HbnTheme.radiusCard),
            overlayColor: WidgetStatePropertyAll(
              colors.primary.withValues(alpha: .08),
            ),
            child: Padding(
              padding: const EdgeInsets.all(HbnTheme.space16),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 46,
                    height: 46,
                    decoration: BoxDecoration(
                      color: unread
                          ? colors.primaryContainer
                          : colors.surfaceContainer,
                      borderRadius: BorderRadius.circular(HbnTheme.radiusSmall),
                    ),
                    child: Icon(
                      noticeIcon(item),
                      color: unread ? colors.primary : colors.onSurfaceVariant,
                      size: 23,
                    ),
                  ),
                  const SizedBox(width: HbnTheme.space12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                noticeTitle(item),
                                style: theme.textTheme.titleMedium?.copyWith(
                                  fontWeight: unread
                                      ? FontWeight.w800
                                      : FontWeight.w600,
                                ),
                              ),
                            ),
                            if (unread)
                              CircleAvatar(
                                radius: 4,
                                backgroundColor: colors.primary,
                              ),
                          ],
                        ),
                        if (detail != null && detail.isNotEmpty) ...[
                          const SizedBox(height: 4),
                          Text(
                            detail,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: theme.textTheme.bodyMedium,
                          ),
                        ],
                        const SizedBox(height: 7),
                        Text(
                          noticeTime(item),
                          style: theme.textTheme.labelMedium?.copyWith(
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 3),
                  Icon(
                    CupertinoIcons.chevron_right,
                    color: colors.onSurfaceVariant,
                    size: 16,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Future<void> change(String key, bool value) async {
    if (preferences == null || saving) return;
    final before = Json.of(preferences!);
    setState(() {
      saving = true;
      preferences = {...before, key: value};
    });
    try {
      final updated = await widget.model.api.session.put(
        'notifications/preferences',
        preferences!,
      );
      if (mounted) setState(() => preferences = updated);
      if (key != 'typing' && key != 'presence') await load();
    } on Problem catch (e) {
      if (mounted) {
        setState(() => preferences = before);
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  Future<void> open(Json item) async {
    final id = item['id'] as String;
    try {
      await widget.model.api.session.put('notifications/seen/$id', {});
      if (mounted) setState(() => item['seen'] = true);
    } on Problem catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.message)));
      }
      return;
    }
    if (!mounted) return;
    if (item['kind'] == 'connection') {
      await Navigator.push<void>(
        context,
        CupertinoPageRoute(builder: (_) => ConnectionsPage(widget.model)),
      );
      if (mounted) load();
    } else if (item['kind'] == 'review') {
      await Navigator.push<void>(
        context,
        CupertinoPageRoute(
          builder: (_) =>
              ReviewsPage(widget.model.api.session, widget.model.api.me),
        ),
      );
    } else if (item['kind'] == 'business-lead') {
      await Navigator.push<void>(
        context,
        CupertinoPageRoute(
          builder: (_) => BusinessLeadsPage(widget.model.api.session),
        ),
      );
    } else if (item['kind'] == 'event-cancelled' ||
        item['kind'] == 'event-reminder') {
      await Navigator.push<void>(
        context,
        CupertinoPageRoute(
          builder: (_) => CityGroupsPage(widget.model.api.session),
        ),
      );
    } else if (item['kind'] == 'education-approved' ||
        item['kind'] == 'education-rejected') {
      await Navigator.push<void>(
        context,
        CupertinoPageRoute(
          builder: (_) => EducationPage(widget.model.api.session),
        ),
      );
    } else if ((item['kind'] as String? ?? '').startsWith('membership-')) {
      await Navigator.push<void>(
        context,
        CupertinoPageRoute(
          builder: (_) => BillingPage(widget.model.api.session),
        ),
      );
    } else if (item['kind'] == 'message') {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Open Chats to see your messages.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = Theme.of(context).colorScheme;
    final gutter = HbnTheme.gutter(MediaQuery.sizeOf(context).width);
    final unread = items.where((item) => item['seen'] != true).length;
    final visible = selectedView == 0
        ? items
        : items.where((item) => item['seen'] != true).toList();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          IconButton(
            tooltip: 'Refresh notifications',
            onPressed: load,
            icon: const Icon(CupertinoIcons.refresh),
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 620),
            child: RefreshIndicator.adaptive(
              onRefresh: load,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: EdgeInsets.all(gutter),
                children: [
                  Text(
                    'YOUR NETWORK',
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: colors.primary,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.4,
                    ),
                  ),
                  const SizedBox(height: HbnTheme.space8),
                  Text(
                    'Stay in the loop.',
                    style: theme.textTheme.headlineLarge,
                  ),
                  const SizedBox(height: HbnTheme.space8),
                  Text(
                    unread == 0
                        ? 'You’re all caught up with your recent activity.'
                        : '$unread new ${unread == 1 ? 'update' : 'updates'} in your recent activity.',
                    style: theme.textTheme.bodyLarge,
                  ),
                  const SizedBox(height: HbnTheme.space24),
                  CupertinoSlidingSegmentedControl<int>(
                    groupValue: selectedView,
                    backgroundColor: colors.surfaceContainer,
                    thumbColor: colors.surface,
                    children: const {
                      0: Padding(
                        padding: EdgeInsets.symmetric(vertical: 10),
                        child: Text('All activity'),
                      ),
                      1: Padding(
                        padding: EdgeInsets.symmetric(vertical: 10),
                        child: Text('Unread'),
                      ),
                    },
                    onValueChanged: (value) {
                      if (value != null) setState(() => selectedView = value);
                    },
                  ),
                  const SizedBox(height: HbnTheme.space24),
                  Text('Recent activity', style: theme.textTheme.titleLarge),
                  const SizedBox(height: HbnTheme.space12),
                  if (loading && items.isEmpty)
                    const Skeleton(LoadingShape.people)
                  else if (error != null)
                    MemberStatus(
                      'Couldn’t load notifications',
                      detail: error,
                      retry: load,
                      icon: CupertinoIcons.wifi_slash,
                    )
                  else if (visible.isEmpty)
                    MemberStatus(
                      selectedView == 0
                          ? 'You’re all caught up'
                          : 'No unread updates',
                      icon: CupertinoIcons.bell,
                    )
                  else ...[
                    for (final item in visible) noticeTile(item),
                    if (cursor != null)
                      OutlinedButton(
                        onPressed: loading ? null : () => load(more: true),
                        child: const Text('Load more'),
                      ),
                  ],
                  const SizedBox(height: HbnTheme.space24),
                  HbnGlassSurface(
                    radius: HbnTheme.radiusCard,
                    child: Padding(
                      padding: const EdgeInsets.all(HbnTheme.space16),
                      child: Row(
                        children: [
                          const HbnBrandMark(size: 42),
                          const SizedBox(width: HbnTheme.space12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'ALERT PREVIEW',
                                  style: theme.textTheme.labelSmall?.copyWith(
                                    color: colors.primary,
                                    fontWeight: FontWeight.w800,
                                    letterSpacing: 1.1,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  'HBN member updates',
                                  style: theme.textTheme.titleMedium,
                                ),
                                Text(
                                  'Your next connection starts here.',
                                  style: theme.textTheme.bodySmall,
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: HbnTheme.space32),
                  Text('Preferences', style: theme.textTheme.titleLarge),
                  const SizedBox(height: HbnTheme.space12),
                  if (preferenceError != null)
                    MemberStatus(
                      'Couldn’t load preferences',
                      icon: CupertinoIcons.wifi_slash,
                      detail: preferenceError,
                      retry: loadPreferences,
                    )
                  else if (preferences == null)
                    const Skeleton(LoadingShape.details)
                  else
                    GroupSurface(
                      child: Column(
                        children: [
                          for (final entry in const {
                            'messages': 'Messages',
                            'connections': 'Connection requests',
                            'reviews': 'Reviews',
                            'typing': 'Share typing activity',
                            'presence': 'Share online presence',
                          }.entries)
                            SwitchListTile.adaptive(
                              title: Text(entry.value),
                              value: preferences![entry.key] == true,
                              onChanged: saving
                                  ? null
                                  : (value) => change(entry.key, value),
                            ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
