import 'dart:async';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';
import 'chat_api.dart';

class ChatAvatar extends StatelessWidget {
  const ChatAvatar(this.name, {super.key, this.radius = 19});
  final String name;
  final double radius;
  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final initials = name
        .split(RegExp(r'\s+'))
        .where((s) => s.isNotEmpty)
        .take(2)
        .map((s) => s.characters.first)
        .join()
        .toUpperCase();
    return ExcludeSemantics(
      child: CircleAvatar(
        radius: radius,
        foregroundColor: c.primary,
        backgroundColor: c.primaryContainer,
        child: initials.isEmpty
            ? const Icon(CupertinoIcons.person)
            : Padding(
                padding: const EdgeInsets.all(5),
                child: FittedBox(
                  child: Text(
                    initials,
                    style: TextStyle(
                      fontSize: radius * .73,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
      ),
    );
  }
}

class Conversation extends StatefulWidget {
  const Conversation(this.api, this.peer, this.name, {super.key});
  final ChatApi api;
  final String peer, name;
  @override
  State<Conversation> createState() => _ConversationState();
}

class _ConversationState extends State<Conversation> {
  final input = TextEditingController();
  final scroll = ScrollController();
  final rows = <Json>[];
  final seen = <String>{};
  late final Timer timer;
  String? cursor, error, sendError;
  ({String text, String id})? attempt;
  bool loading = false, sending = false, locked = false, loaded = false;
  bool get active =>
      mounted &&
      ModalRoute.of(context)?.isCurrent == true &&
      WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed;
  @override
  void initState() {
    super.initState();
    fetch();
    timer = Timer.periodic(const Duration(seconds: 12), (_) {
      if (active &&
          !locked &&
          error == null &&
          scroll.hasClients &&
          scroll.offset < 80) {
        fetch();
      }
    });
  }

  @override
  void dispose() {
    timer.cancel();
    scroll.dispose();
    input.dispose();
    super.dispose();
  }

  Future<void> fetch({bool older = false}) async {
    if (loading || locked || sending) return;
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final page = await widget.api.history(
        widget.peer,
        before: older ? cursor : null,
      );
      if (!mounted || locked) return;
      final messages = (page['items'] as List).cast<Json>();
      final merged = {for (final row in rows) row['id'] as String: row};
      for (final message in messages) {
        merged[message['id']] = message;
      }
      if (older ||
          !loaded ||
          rows.isEmpty ||
          (messages.isNotEmpty &&
              !messages.any(
                (item) => rows.any((r) => r['id'] == item['id']),
              ))) {
        cursor = page['nextCursor'];
      }
      rows
        ..clear()
        ..addAll(merged.values)
        ..sort((a, b) => (b['id'] as String).compareTo(a['id']));
      loaded = true;
    } catch (e) {
      if (e is Problem && [403, 404].contains(e.status)) {
        locked = true;
        rows.clear();
        error =
            'This conversation is unavailable. Check your connection status and membership.';
      } else {
        error = 'Couldn’t update messages.';
      }
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> send() async {
    final text = input.text.trim();
    if (text.isEmpty || sending || locked || !loaded) return;
    if (attempt?.text != text) attempt = (text: text, id: messageId());
    setState(() {
      sending = true;
      sendError = null;
    });
    try {
      final message = await widget.api.send(widget.peer, text, attempt!.id);
      if (!mounted || locked) return;
      rows.removeWhere((r) => r['id'] == message['id']);
      rows.insert(0, message);
      input.clear();
      attempt = null;
      if (scroll.hasClients) scroll.jumpTo(0);
    } catch (e) {
      if (e is Problem && [403, 404].contains(e.status)) {
        locked = true;
        rows.clear();
        error = 'This conversation is no longer available.';
      } else {
        sendError = 'Couldn’t confirm delivery. Try sending again.';
      }
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  Future<void> markRead(String id) async {
    if (!active || !seen.add(id)) return;
    try {
      await widget.api.read(id);
    } catch (_) {
      seen.remove(id);
    }
  }

  String date(DateTime d) {
    final today = DateUtils.dateOnly(DateTime.now());
    if (DateUtils.isSameDay(today, d)) return 'Today';
    if (DateUtils.isSameDay(today.subtract(const Duration(days: 1)), d)) {
      return 'Yesterday';
    }
    return MaterialLocalizations.of(context).formatMediumDate(d);
  }

  Widget bubble(BuildContext context, int index) {
    final row = rows[index];
    final mine = row['senderId'] == widget.api.me;
    final theme = Theme.of(context);
    final c = theme.colorScheme;
    final when = DateTime.parse(row['createdAt']).toLocal();
    final previous = index + 1 < rows.length ? rows[index + 1] : null;
    final newDay =
        previous == null ||
        !DateUtils.isSameDay(
          when,
          DateTime.parse(previous['createdAt']).toLocal(),
        );
    final starts = newDay || previous['senderId'] != row['senderId'];
    final ends =
        index == 0 ||
        rows[index - 1]['senderId'] != row['senderId'] ||
        !DateUtils.isSameDay(
          when,
          DateTime.parse(rows[index - 1]['createdAt']).toLocal(),
        );
    if (!mine &&
        row['readAt'] == null &&
        row['text'] != null &&
        row['recipientId'] == widget.api.me) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!context.mounted || !active) return;
        final box = context.findRenderObject() as RenderBox?;
        final viewport = scroll.hasClients
            ? scroll.position.context.notificationContext?.findRenderObject()
                  as RenderBox?
            : null;
        if (box == null ||
            viewport == null ||
            !box.hasSize ||
            !viewport.hasSize) {
          return;
        }
        final y =
            box.localToGlobal(Offset.zero).dy -
            viewport.localToGlobal(Offset.zero).dy;
        if (y < viewport.size.height && y + box.size.height > 0) {
          markRead(row['id']);
        }
      });
    }
    const round = Radius.circular(21), small = Radius.circular(7);
    final time = TimeOfDay.fromDateTime(when).format(context);
    final status = row['readAt'] != null
        ? 'Seen'
        : row['deliveredAt'] != null
        ? 'Delivered'
        : 'Sent';
    return Column(
      crossAxisAlignment: mine
          ? CrossAxisAlignment.end
          : CrossAxisAlignment.start,
      children: [
        if (newDay)
          Center(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 16),
              child: Text(
                date(when),
                style: theme.textTheme.labelMedium!.copyWith(
                  color: c.onSurfaceVariant,
                ),
              ),
            ),
          ),
        Padding(
          padding: EdgeInsets.only(top: starts ? 10 : 3),
          child: Row(
            mainAxisAlignment: mine
                ? MainAxisAlignment.end
                : MainAxisAlignment.start,
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              if (!mine) ...[
                ends
                    ? ChatAvatar(widget.name, radius: 14)
                    : const SizedBox(width: 28),
                const SizedBox(width: 7),
              ],
              Flexible(
                child: ConstrainedBox(
                  constraints: BoxConstraints(
                    maxWidth:
                        MediaQuery.sizeOf(context).width.clamp(0, 620) * .73,
                  ),
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: mine ? c.primary : c.surface,
                      borderRadius: BorderRadius.only(
                        topLeft: !mine && !starts ? small : round,
                        topRight: mine && !starts ? small : round,
                        bottomLeft: !mine && !ends ? small : round,
                        bottomRight: mine && !ends ? small : round,
                      ),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 15,
                        vertical: 10,
                      ),
                      child: Text(
                        row['text'] ?? 'Message removed',
                        style: theme.textTheme.bodyLarge!.copyWith(
                          color: mine ? c.onPrimary : c.onSurface,
                          fontStyle: row['text'] == null
                              ? FontStyle.italic
                              : null,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        if (ends)
          Padding(
            padding: EdgeInsets.only(top: 4, left: mine ? 0 : 37, right: 4),
            child: Text(
              mine && index == 0 ? '$time · $status' : time,
              style: theme.textTheme.bodySmall!.copyWith(
                color: c.onSurfaceVariant,
              ),
            ),
          ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final c = theme.colorScheme;
    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            ChatAvatar(widget.name),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                widget.name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
        actions: [
          if (!locked)
            IconButton(
              tooltip: 'Refresh messages',
              onPressed: loading ? null : fetch,
              icon: const Icon(CupertinoIcons.refresh),
            ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 620),
            child: Column(
              children: [
                Expanded(
                  child: ListView.builder(
                    controller: scroll,
                    reverse: true,
                    cacheExtent: 0,
                    keyboardDismissBehavior:
                        ScrollViewKeyboardDismissBehavior.onDrag,
                    padding: const EdgeInsets.fromLTRB(14, 12, 14, 10),
                    itemCount: rows.length + 1,
                    itemBuilder: (ctx, i) {
                      if (i < rows.length) {
                        return Builder(
                          builder: (itemContext) => bubble(itemContext, i),
                        );
                      }
                      if (loading && !loaded) {
                        return const Skeleton(LoadingShape.bubbles);
                      }
                      if (error != null) {
                        return MemberStatus(
                          error!,
                          icon: CupertinoIcons.exclamationmark_circle,
                          retry: locked
                              ? null
                              : () => fetch(older: cursor != null),
                        );
                      }
                      if (cursor != null) {
                        return Center(
                          child: TextButton(
                            onPressed: loading
                                ? null
                                : () => fetch(older: true),
                            child: const Text('Earlier messages'),
                          ),
                        );
                      }
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 24),
                        child: Column(
                          children: [
                            ChatAvatar(widget.name, radius: 35),
                            const SizedBox(height: 10),
                            Text(
                              widget.name,
                              textAlign: TextAlign.center,
                              style: theme.textTheme.titleLarge,
                            ),
                            const SizedBox(height: 5),
                            Text(
                              rows.isEmpty
                                  ? 'Start a conversation'
                                  : 'You’re connected on HBN',
                              textAlign: TextAlign.center,
                              style: theme.textTheme.bodyMedium,
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                ),
                if (sendError != null)
                  Flexible(
                    fit: FlexFit.loose,
                    child: SingleChildScrollView(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        child: Semantics(
                          liveRegion: true,
                          child: Text(
                            sendError!,
                            style: TextStyle(color: c.error),
                          ),
                        ),
                      ),
                    ),
                  ),
                if (loaded && !locked)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 6, 12, 10),
                    child: GroupSurface(
                      child: Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: input,
                              minLines: 1,
                              maxLines:
                                  MediaQuery.sizeOf(context).height -
                                          MediaQuery.viewInsetsOf(
                                            context,
                                          ).bottom <
                                      350
                                  ? 1
                                  : 4,
                              readOnly: sending,
                              maxLength: 2000,
                              textCapitalization: TextCapitalization.sentences,
                              keyboardType: TextInputType.multiline,
                              decoration:
                                  const InputDecoration.collapsed(
                                    hintText: 'Message…',
                                  ).copyWith(
                                    counterText: '',
                                    isCollapsed: false,
                                    filled: false,
                                    contentPadding: const EdgeInsets.fromLTRB(
                                      16,
                                      12,
                                      6,
                                      12,
                                    ),
                                    border: InputBorder.none,
                                    enabledBorder: InputBorder.none,
                                    focusedBorder: InputBorder.none,
                                  ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(4),
                            child: ValueListenableBuilder(
                              valueListenable: input,
                              builder: (context, value, _) => IconButton.filled(
                                tooltip: 'Send message',
                                onPressed: sending || value.text.trim().isEmpty
                                    ? null
                                    : send,
                                icon: sending
                                    ? const CupertinoActivityIndicator()
                                    : const Icon(
                                        CupertinoIcons.arrow_up,
                                        size: 23,
                                      ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
