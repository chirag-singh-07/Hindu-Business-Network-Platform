import 'package:flutter/material.dart';
import 'feed/social.dart';
import 'auth/session.dart';

String failure(Object e) =>
    e is Problem ? e.message : 'Unable to load this update. Please try again.';

class Timeline extends ChangeNotifier {
  final Social api;
  Timeline(this.api);
  final posts = <Json>[];
  final saved = <String, Json>{};
  final pending = <String>{};
  String? cursor, error;
  bool loading = false, disposed = false, append = false;
  int revision = 0;
  void emit() {
    if (!disposed) notifyListeners();
  }

  @override
  void dispose() {
    disposed = true;
    super.dispose();
  }

  Future<void> load({bool more = false}) async {
    if (loading || disposed || (more && cursor == null)) return;
    final request = revision;
    loading = true;
    append = more;
    error = null;
    emit();
    try {
      final page = await api.page('posts/feed', cursor: more ? cursor : null);
      if (disposed) return;
      final rows = (page['items'] as List).cast<Json>();
      final next = <String, Json>{
        if (more || request != revision)
          for (final p in posts) p['id']: p,
      };
      for (final p in rows) {
        final id = p['id'] as String;
        if (!next.containsKey(id)) next[id] = p;
        if (saved.containsKey(id)) saved[id] = next[id]!;
      }
      posts
        ..clear()
        ..addAll(next.values);
      cursor = page['nextCursor'];
    } catch (e) {
      error = failure(e);
    } finally {
      loading = false;
      emit();
    }
  }

  void insert(Json post) {
    revision++;
    posts.removeWhere((p) => p['id'] == post['id']);
    posts.insert(0, post);
    emit();
  }

  void bookmark(Json p) {
    if (saved.remove(p['id']) == null) saved[p['id']] = p;
    emit();
  }

  void patch(Json post, Json fields) {
    revision++;
    post.addAll(fields);
    for (final p in posts) {
      if (p['id'] == post['id']) p.addAll(fields);
    }
    saved[post['id']]?.addAll(fields);
    emit();
  }

  Future<void> like(Json post) async {
    final id = post['id'] as String;
    if (!pending.add(id)) return;
    emit();
    try {
      final before = post['liked'] == true;
      final liked = await api.react(id, before);
      final count =
          (post['likes'] as int? ?? 0) +
          (before == liked
              ? 0
              : liked
              ? 1
              : -1);
      patch(post, {'liked': liked, 'likes': count < 0 ? 0 : count});
    } finally {
      pending.remove(id);
      emit();
    }
  }
}

class Avatar extends StatelessWidget {
  final String name;
  const Avatar(this.name, {super.key});
  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final words = name.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty);
    final initials = words
        .take(2)
        .map((w) => w.characters.first)
        .join()
        .toUpperCase();
    return CircleAvatar(
      radius: 21,
      backgroundColor: colors.primaryContainer,
      foregroundColor: colors.primary,
      child: Padding(
        padding: const EdgeInsets.all(5),
        child: FittedBox(
          fit: BoxFit.scaleDown,
          child: Text(
            initials.isEmpty ? '?' : initials,
            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
          ),
        ),
      ),
    );
  }
}
