import 'dart:async';
import 'package:flutter/material.dart';
import '../network.dart';
import '../auth/session.dart';
import '../feed/social.dart';

class Directory extends StatefulWidget {
  final Social api;
  const Directory(this.api, {super.key});
  @override
  State<Directory> createState() => _DirectoryState();
}

class _DirectoryState extends State<Directory> {
  String query = '';
  int rev = 0;
  String? cursor, error;
  Timer? timer;
  final rows = <Json>[];
  bool loading = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  Future<void> load({bool more = false}) async {
    final request = ++rev;
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final page = await widget.api.page(
        'directory',
        query: query,
        cursor: more ? cursor : null,
      );
      if (!mounted || rev != request) return;
      if (!more) rows.clear();
      rows.addAll((page['items'] as List).cast<Json>());
      cursor = page['nextCursor'];
    } catch (e) {
      if (request == rev) error = failure(e);
    } finally {
      if (mounted && request == rev) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.all(16),
    children: [
      Text('Find members', style: Theme.of(context).textTheme.headlineSmall),
      const SizedBox(height: 12),
      TextField(
        maxLength: 80,
        decoration: const InputDecoration(
          prefixIcon: Icon(Icons.search),
          hintText: 'Search by display name',
        ),
        onChanged: (v) {
          timer?.cancel();
          rev++;
          setState(() {
            rows.clear();
            cursor = null;
            query = v.trim();
            loading = true;
            error = null;
          });
          timer = Timer(const Duration(milliseconds: 400), load);
        },
      ),
      for (final m in rows)
        ListTile(
          leading: Avatar(m['displayName']),
          title: Text(m['displayName']),
          subtitle: m['headline'] == null ? null : Text(m['headline']),
        ),
      if (loading)
        const LinearProgressIndicator()
      else if (error != null)
        TextButton(onPressed: () => load(), child: Text('$error Retry'))
      else if (rows.isEmpty)
        const Text('No matching members.')
      else if (cursor != null)
        TextButton(
          onPressed: () => load(more: true),
          child: const Text('Load more'),
        ),
    ],
  );
}
