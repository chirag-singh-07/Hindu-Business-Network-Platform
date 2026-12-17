import 'dart:async';
import 'package:flutter/cupertino.dart';
import '../core/theme/app_theme.dart';
import '../core/member_widgets.dart';

import 'package:flutter/material.dart';
import '../network.dart';
import '../auth/session.dart';
import '../profile/profile_page.dart';

class Directory extends StatefulWidget {
  final Timeline model;
  const Directory(this.model, {super.key});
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
    search.dispose();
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
      final page = await widget.model.api.page(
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

  final search = TextEditingController();
  void updateQuery(String value) {
    timer?.cancel();
    rev++;
    setState(() {
      rows.clear();
      cursor = null;
      query = value.trim();
      loading = true;
      error = null;
    });
    timer = Timer(const Duration(milliseconds: 400), load);
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final gutter = HbnTheme.gutter(MediaQuery.sizeOf(context).width);
    final colors = theme.colorScheme;
    return ListView(
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      padding: EdgeInsets.fromLTRB(gutter, 8, gutter, 20),
      children: [
        Semantics(
          header: true,
          child: Text('Find members', style: theme.textTheme.headlineLarge),
        ),
        const SizedBox(height: 16),
        TextField(
          controller: search,
          maxLength: 80,
          textInputAction: TextInputAction.search,
          decoration: InputDecoration(
            counterText: '',
            border: InputBorder.none,
            enabledBorder: OutlineInputBorder(
              borderSide: BorderSide.none,
              borderRadius: BorderRadius.circular(16),
            ),
            prefixIcon: const Icon(CupertinoIcons.search, size: 20),
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 12,
              vertical: 13,
            ),
            hintText: 'Search by display name',
            suffixIcon: search.text.isEmpty
                ? null
                : IconButton(
                    tooltip: 'Clear search',
                    icon: const Icon(
                      CupertinoIcons.xmark_circle_fill,
                      size: 19,
                    ),
                    onPressed: () {
                      search.clear();
                      updateQuery('');
                    },
                  ),
          ),
          onChanged: updateQuery,
        ),
        const SizedBox(height: 20),
        if (rows.isNotEmpty)
          GroupSurface(
            child: Column(
              children: [
                for (final (i, m) in rows.indexed) ...[
                  if (i > 0) const Divider(height: 1, indent: 74),
                  ListTile(
                    onTap: m['userId'] == null
                        ? null
                        : () => openMember(context, widget.model, m['userId']),
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 5,
                    ),
                    leading: Avatar(m['displayName']),
                    title: Text(
                      m['displayName'],
                      style: theme.textTheme.titleMedium!.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    subtitle: m['headline'] == null
                        ? null
                        : Text(
                            m['headline'],
                            style: theme.textTheme.bodyMedium!.copyWith(
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                  ),
                ],
              ],
            ),
          ),
        if (loading)
          const Skeleton(LoadingShape.people)
        else if (error != null)
          MemberStatus(
            'Couldn’t load members',
            icon: CupertinoIcons.exclamationmark_circle,
            detail: error,
            retry: () => load(),
          )
        else if (rows.isEmpty)
          MemberStatus(
            'No matching members.',
            icon: CupertinoIcons.person_2,
            detail: query.isEmpty
                ? null
                : 'Try a shorter name or clear the search.',
          )
        else if (cursor != null)
          TextButton(
            onPressed: () => load(more: true),
            child: const Text('Load more'),
          ),
      ],
    );
  }
}
