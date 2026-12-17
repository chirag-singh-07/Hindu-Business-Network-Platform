import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';
import '../auth/auth_layout.dart';
import '../auth/session.dart';
import '../network.dart';

class Thread extends StatefulWidget {
  final Timeline model;
  final Json post;
  final bool likes;
  const Thread(this.model, this.post, {super.key, this.likes = false});
  @override
  State<Thread> createState() => _ThreadState();
}

class _ThreadState extends State<Thread> {
  final rows = <Json>[];
  final reply = TextEditingController();
  String? cursor, error, sendError;
  bool loading = false, sending = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    scroll.dispose();
    reply.dispose();
    super.dispose();
  }

  Future<void> load({bool more = false}) async {
    if (loading || sending) return;
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final page = await widget.model.api.page(
        "posts/${widget.post['id']}/${widget.likes ? 'likes' : 'comments'}",
        cursor: more ? cursor : null,
      );
      if (!mounted) return;
      if (!more) rows.clear();
      final key = widget.likes ? 'userId' : 'id';
      for (final row in (page['items'] as List).cast<Json>()) {
        if (!rows.any((r) => r[key] == row[key])) rows.add(row);
      }
      cursor = page['nextCursor'];
      if (!widget.likes && cursor == null) {
        widget.model.patch(widget.post, {'comments': rows.length});
      }
    } catch (e) {
      error = failure(e);
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  Future<void> send() async {
    final content = reply.text.trim();
    if (content.isEmpty || content.length > 2000 || sending || loading) return;
    setState(() {
      sending = true;
      sendError = null;
    });
    try {
      final post = widget.post;
      final result = await widget.model.api.comment(post['id'], content);
      widget.model.patch(post, {'comments': (post['comments'] ?? 0) + 1});
      if (!mounted) return;
      rows.insert(0, result);
      reply.clear();
      if (scroll.hasClients) scroll.jumpTo(0);
    } catch (e) {
      sendError = failure(e);
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  final scroll = ScrollController();
  @override
  Widget build(BuildContext context) {
    final likes = widget.likes;
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final gutter = HbnTheme.gutter(MediaQuery.sizeOf(context).width);
    final canSend =
        !loading &&
        !sending &&
        reply.text.trim().isNotEmpty &&
        reply.text.trim().length <= 2000;
    return Scaffold(
      appBar: AppBar(
        leading: BackButton(color: colors.primary),
        title: Text(likes ? 'Liked by' : 'Comments'),
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 620),
            child: Column(
              children: [
                Expanded(
                  child: RefreshIndicator.adaptive(
                    onRefresh: load,
                    child: ListView.builder(
                      controller: scroll,
                      physics: const AlwaysScrollableScrollPhysics(),
                      keyboardDismissBehavior:
                          ScrollViewKeyboardDismissBehavior.onDrag,
                      padding: EdgeInsets.fromLTRB(gutter, 8, gutter, 16),
                      itemCount: rows.length + 2,
                      itemBuilder: (context, i) {
                        if (i == 0) {
                          return likes
                              ? const Padding(
                                  padding: EdgeInsets.only(bottom: 16),
                                  child: AuthMessage(
                                    'Only profiles visible to you are listed.',
                                  ),
                                )
                              : const SizedBox.shrink();
                        }
                        if (i > rows.length) {
                          if (loading) {
                            return Skeleton(
                              likes
                                  ? LoadingShape.people
                                  : LoadingShape.bubbles,
                            );
                          }
                          if (error != null) {
                            return MemberStatus(
                              'Couldn’t load ${likes ? 'likes' : 'comments'}',
                              icon: CupertinoIcons.exclamationmark_circle,
                              detail: error,
                              retry: () => load(more: cursor != null),
                            );
                          }
                          if (cursor != null) {
                            return TextButton(
                              onPressed: () => load(more: true),
                              child: const Text('Load more'),
                            );
                          }
                          if (rows.isEmpty) {
                            return MemberStatus(
                              likes
                                  ? 'No visible likes yet.'
                                  : 'Start the conversation.',
                              icon: likes
                                  ? CupertinoIcons.heart
                                  : CupertinoIcons.chat_bubble,
                            );
                          }
                          return const SizedBox.shrink();
                        }
                        final row = rows[i - 1],
                            name = widget.model.api.byline(row);
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Avatar(name),
                              const SizedBox(width: 10),
                              Expanded(
                                child: GroupSurface(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 16,
                                    vertical: 12,
                                  ),
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        name,
                                        style: theme.textTheme.titleSmall!
                                            .copyWith(
                                              fontWeight: FontWeight.w700,
                                            ),
                                      ),
                                      if (!likes) ...[
                                        const SizedBox(height: 4),
                                        Text(
                                          row['content'],
                                          style: theme.textTheme.bodyLarge!
                                              .copyWith(
                                                color: colors.onSurface,
                                              ),
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
                ),
                if (!likes)
                  Padding(
                    padding: EdgeInsets.fromLTRB(gutter, 6, gutter, 8),
                    child: Column(
                      children: [
                        if (sendError != null)
                          AuthMessage(sendError!, isError: true),
                        TextField(
                          controller: reply,
                          readOnly: sending,
                          maxLength: 2000,
                          maxLines: MediaQuery.viewInsetsOf(context).bottom > 0
                              ? 2
                              : 4,
                          minLines: 1,
                          onChanged: (_) => setState(() {}),
                          decoration: InputDecoration(
                            hintText: 'Write a comment',
                            counterText: reply.text.length < 1800 ? '' : null,
                            enabledBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(24),
                              borderSide: BorderSide(
                                color: colors.outline.withValues(alpha: .5),
                              ),
                            ),
                            focusedBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(24),
                              borderSide: BorderSide(
                                color: colors.primary,
                                width: 1.5,
                              ),
                            ),
                            suffixIcon: IconButton(
                              tooltip: 'Send comment',
                              color: colors.primary,
                              onPressed: canSend ? send : null,
                              icon: sending
                                  ? CupertinoActivityIndicator(
                                      animating:
                                          !MediaQuery.disableAnimationsOf(
                                            context,
                                          ),
                                    )
                                  : const Icon(
                                      CupertinoIcons.arrow_up_circle_fill,
                                      size: 30,
                                    ),
                            ),
                          ),
                        ),
                      ],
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
