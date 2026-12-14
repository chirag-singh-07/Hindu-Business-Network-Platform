import 'package:flutter/material.dart';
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
    return Scaffold(
      appBar: AppBar(title: Text(likes ? 'Liked by' : 'Comments')),
      body: SafeArea(
        child: Column(
          children: [
            if (likes)
              const Padding(
                padding: EdgeInsets.all(12),
                child: Text('Only profiles visible to you are listed.'),
              ),
            Expanded(
              child: RefreshIndicator(
                onRefresh: load,
                child: ListView.builder(
                  controller: scroll,
                  physics: const AlwaysScrollableScrollPhysics(),
                  itemCount: rows.length + 1,
                  itemBuilder: (context, i) {
                    if (i == rows.length) {
                      if (loading) return const LinearProgressIndicator();
                      if (error != null) {
                        return TextButton(
                          onPressed: () => load(more: cursor != null),
                          child: Text('$error Retry'),
                        );
                      }
                      if (cursor != null) {
                        return TextButton(
                          onPressed: () => load(more: true),
                          child: const Text('Load more'),
                        );
                      }
                      if (rows.isEmpty) {
                        return Center(
                          child: Text(
                            likes
                                ? 'No visible likes yet.'
                                : 'Start the conversation.',
                          ),
                        );
                      }
                      return const SizedBox.shrink();
                    }
                    final row = rows[i], name = widget.model.api.byline(row);
                    return ListTile(
                      leading: Avatar(name),
                      title: Text(name),
                      subtitle: likes ? null : Text(row['content']),
                    );
                  },
                ),
              ),
            ),
            if (sendError != null) Text(sendError!),
            if (!likes)
              Padding(
                padding: const EdgeInsets.all(12),
                child: TextField(
                  controller: reply,
                  readOnly: sending,
                  maxLength: 2000,
                  maxLines: 4,
                  minLines: 1,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    hintText: 'Write a comment',
                    suffixIcon: IconButton(
                      tooltip: 'Send comment',
                      onPressed:
                          loading ||
                              sending ||
                              reply.text.trim().isEmpty ||
                              reply.text.trim().length > 2000
                          ? null
                          : send,
                      icon: sending
                          ? const CircularProgressIndicator()
                          : const Icon(Icons.send_rounded),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
