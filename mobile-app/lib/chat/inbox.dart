import 'dart:async';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';
import '../feed/social.dart';
import 'chat_api.dart';
import 'conversation.dart';

class Inbox extends StatefulWidget {
  const Inbox(this.social, {super.key, this.contacts = false});
  final Social social;
  final bool contacts;
  @override
  State<Inbox> createState() => _InboxState();
}

class _InboxState extends State<Inbox> {
  late final api = ChatApi(widget.social);
  final rows = <String, Json>{};
  final names = <String, String>{}, previews = <String, String>{};
  final search = TextEditingController();
  String query = '';
  String? cursor;
  bool refreshPending = false;
  bool busy = false, restricted = false, failed = false, unread = false;
  Timer? timer;
  bool get contacts => widget.contacts;
  @override
  void initState() {
    super.initState();
    load();
    if (!contacts) {
      timer = Timer.periodic(const Duration(seconds: 30), (_) {
        if (WidgetsBinding.instance.lifecycleState ==
                AppLifecycleState.resumed &&
            ModalRoute.of(context)?.isCurrent == true &&
            rows.length <= 12 &&
            !restricted &&
            !failed &&
            query.isEmpty) {
          load(quiet: true);
        }
      });
    }
  }

  @override
  void dispose() {
    timer?.cancel();
    search.dispose();
    super.dispose();
  }

  Future<void> load({bool more = false, bool quiet = false}) async {
    if (busy) {
      if (!more) refreshPending = true;
      return;
    }
    setState(() {
      busy = true;
      failed = false;
      restricted = false;
    });
    try {
      final result = await api.list(
        contacts: contacts,
        cursor: more ? cursor : null,
      );
      if (!mounted) return;
      final next = <String, Json>{};
      for (final item in (result['items'] as List).cast<Json>()) {
        final id = item[contacts ? 'otherMemberId' : 'peerId'] as String;
        next[id] = item;
      }
      if (!more) {
        rows.clear();
        names.removeWhere((id, _) => !next.containsKey(id));
        if (!quiet) {
          names.clear();
          previews.clear();
        }
      }
      rows.addAll(next);
      cursor = result['nextCursor'];
      if (!contacts) {
        previews.removeWhere(
          (key, _) => !rows.values.any((r) => r['lastMessageId'] == key),
        );
      }
      setState(() {});
      final ids = next.keys.toList();
      for (var i = 0; i < ids.length && mounted; i += 3) {
        await Future.wait(
          ids.skip(i).take(3).map((id) async {
            if (!names.containsKey(id) || !quiet) {
              try {
                names[id] = await api.name(id);
              } catch (_) {
                return;
              }
            }
            final latest = next[id]?['lastMessageId'] as String?;
            if (!mounted || latest == null || previews.containsKey(latest)) {
              return;
            }
            try {
              final page = await api.history(id, limit: 1);
              final last = (page['items'] as List).firstOrNull;
              if (last != null && last['id'] == latest) {
                previews[latest] =
                    (last['senderId'] == api.me ? 'You: ' : '') +
                    (last['text'] as String? ?? 'Message removed');
              }
            } catch (_) {
              /* A preview can be unavailable even when the thread is listed. */
            }
          }),
        );
        if (mounted) setState(() {});
      }
    } catch (e) {
      restricted = e is Problem && e.status == 403;
      if (restricted || (e is Problem && e.status == 401)) {
        rows.clear();
        names.clear();
        previews.clear();
        cursor = null;
      }
      failed = !restricted;
    } finally {
      if (mounted) {
        setState(() => busy = false);
        if (refreshPending) {
          refreshPending = false;
          unawaited(load(quiet: true));
        }
      }
    }
  }

  Future<void> open(String id) async {
    FocusScope.of(context).unfocus();
    final name = names[id]!;
    await Navigator.push<void>(
      context,
      CupertinoPageRoute(builder: (_) => Conversation(api, id, name)),
    );
    if (!mounted) return;
    if (contacts) {
      Navigator.pop(context);
    } else {
      load(quiet: true);
    }
  }

  Future<void> compose() async {
    FocusScope.of(context).unfocus();
    await Navigator.push<void>(
      context,
      CupertinoPageRoute(
        fullscreenDialog: true,
        builder: (_) => Scaffold(
          appBar: AppBar(title: const Text('New message')),
          body: SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 620),
                child: Inbox(widget.social, contacts: true),
              ),
            ),
          ),
        ),
      ),
    );
    if (mounted) load(quiet: true);
  }

  String time(Json row) {
    final when = DateTime.tryParse(row['updatedAt'] ?? '')?.toLocal();
    if (when == null) return '';
    final age = DateTime.now().difference(when);
    if (age.inMinutes < 1) return 'Now';
    if (age.inHours < 1) return '${age.inMinutes}m';
    if (age.inDays < 1) return '${age.inHours}h';
    return MaterialLocalizations.of(context).formatShortDate(when);
  }

  Widget tile(String id) {
    final row = rows[id]!;
    final theme = Theme.of(context);
    final c = theme.colorScheme;
    final count = row['unread'] as int? ?? 0;
    final name = names[id];
    final preview = previews[row['lastMessageId']];
    final emphasis = count > 0;
    return CupertinoButton(
      padding: const EdgeInsets.symmetric(vertical: 12),
      onPressed: name == null
          ? (busy ? null : () => load(quiet: true))
          : () => open(id),
      child: Row(
        children: [
          ChatAvatar(name ?? '', radius: 27),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  name ?? (busy ? 'Loading…' : 'Retry name'),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.titleMedium!.copyWith(
                    fontWeight: emphasis ? FontWeight.w800 : FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  contacts ? 'Connected' : preview ?? 'Open conversation',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.bodyMedium!.copyWith(
                    fontWeight: emphasis ? FontWeight.w600 : FontWeight.w400,
                    color: emphasis ? c.onSurface : c.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          if (contacts)
            Icon(
              CupertinoIcons.chevron_right,
              size: 17,
              color: c.onSurfaceVariant,
            )
          else
            Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(
                  time(row),
                  style: theme.textTheme.bodySmall!.copyWith(
                    color: emphasis ? c.primary : c.onSurfaceVariant,
                  ),
                ),
                if (emphasis) ...[
                  const SizedBox(height: 5),
                  Badge(
                    backgroundColor: c.primary,
                    textColor: c.onPrimary,
                    label: Text(
                      count > 99 ? '99+' : '$count',
                      semanticsLabel: '$count unread',
                    ),
                  ),
                ],
              ],
            ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final c = theme.colorScheme;
    final visible = rows.keys.where((id) {
      if (unread && (rows[id]?['unread'] ?? 0) == 0) return false;
      return query.isEmpty ||
          (names[id] ?? '').toLowerCase().contains(query) ||
          (previews[rows[id]?['lastMessageId']] ?? '').toLowerCase().contains(
            query,
          );
    }).toList();
    final gutter = HbnTheme.gutter(MediaQuery.sizeOf(context).width);
    final head = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (!contacts)
          Row(
            children: [
              Expanded(
                child: Semantics(
                  header: true,
                  child: Text('Messages', style: theme.textTheme.headlineLarge),
                ),
              ),
              if (!restricted && !failed && (rows.isNotEmpty || !busy))
                IconButton(
                  tooltip: 'New message',
                  onPressed: busy && rows.isEmpty ? null : compose,
                  icon: Icon(
                    CupertinoIcons.square_pencil,
                    size: 26,
                    color: c.primary,
                  ),
                ),
            ],
          ),
        if (restricted) const SizedBox(height: 24),
        if (!restricted) ...[
          const SizedBox(height: 14),
          CupertinoSearchTextField(
            controller: search,
            placeholder: contacts ? 'Search connections' : 'Search chats',
            style: theme.textTheme.bodyLarge,
            backgroundColor: c.surface,
            padding: const EdgeInsets.symmetric(vertical: 13, horizontal: 8),
            onChanged: (s) => setState(() => query = s.trim().toLowerCase()),
          ),
          const SizedBox(height: 16),
          if (!contacts)
            Align(
              alignment: Alignment.centerLeft,
              child: CupertinoSlidingSegmentedControl<bool>(
                groupValue: unread,
                onValueChanged: (v) {
                  if (v != null) setState(() => unread = v);
                },
                children: {
                  for (final entry in {false: 'All', true: 'Unread'}.entries)
                    entry.key: Padding(
                      padding: const EdgeInsets.symmetric(
                        vertical: 7,
                        horizontal: 10,
                      ),
                      child: Text(
                        entry.value,
                        style: theme.textTheme.labelLarge,
                      ),
                    ),
                },
              ),
            ),
          const SizedBox(height: 10),
        ],
      ],
    );
    Widget footer() {
      if (restricted) {
        return GroupSurface(
          child: MemberStatus(
            'Messaging is a Premium feature',
            icon: CupertinoIcons.lock,
            detail:
                'An active Premium membership lets you send private messages to accepted connections. Pull down to check your access again.',
          ),
        );
      }
      if (failed) {
        return MemberStatus(
          contacts ? 'Couldn’t load connections' : 'Couldn’t load chats',
          icon: CupertinoIcons.wifi_slash,
          retry: () => load(more: cursor != null),
        );
      }
      if (busy && rows.isEmpty) return const Skeleton(LoadingShape.people);
      return Column(
        children: [
          if (visible.isEmpty && !busy)
            MemberStatus(
              query.isNotEmpty
                  ? 'No matching results'
                  : contacts
                  ? 'No connections yet'
                  : unread
                  ? 'You’re all caught up'
                  : 'No messages yet',
              icon: CupertinoIcons.chat_bubble_2,
              detail: query.isNotEmpty
                  ? 'Try a different name.'
                  : contacts
                  ? 'Accepted connections will appear here.'
                  : unread
                  ? 'New messages will appear here.'
                  : 'Start a private conversation with a connection.',
            ),
          if (cursor != null)
            TextButton(
              onPressed: busy ? null : () => load(more: true),
              child: const Text('Load more'),
            ),
          if (!contacts && rows.isEmpty && !busy)
            FilledButton.icon(
              onPressed: compose,
              icon: const Icon(CupertinoIcons.square_pencil),
              label: const Text('New message'),
            ),
        ],
      );
    }

    return RefreshIndicator.adaptive(
      onRefresh: load,
      child: ListView.builder(
        padding: EdgeInsets.fromLTRB(gutter, 8, gutter, 24),
        physics: const AlwaysScrollableScrollPhysics(),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        itemCount: visible.length + 2,
        itemBuilder: (_, i) => i == 0
            ? head
            : i > visible.length
            ? footer()
            : tile(visible[i - 1]),
      ),
    );
  }
}
