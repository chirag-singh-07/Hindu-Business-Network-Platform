import 'dart:async';
import 'package:flutter/cupertino.dart';
import '../core/theme/app_theme.dart';
import '../core/member_widgets.dart';

import 'package:flutter/material.dart';
import '../network.dart';
import '../auth/session.dart';
import '../profile/profile_page.dart';
import '../profile/profile_photo.dart';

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
    return ListView.builder(
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      padding: EdgeInsets.fromLTRB(gutter, 8, gutter, 20),
      itemCount: rows.length + 2,
      itemBuilder: (context, index) {
        if (index == 0) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Semantics(
                header: true,
                child: Text(
                  'Find members',
                  style: theme.textTheme.headlineLarge,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Meet people and explore businesses across the HBN community.',
                style: theme.textTheme.bodyMedium!.copyWith(
                  color: colors.onSurfaceVariant,
                  height: 1.45,
                ),
              ),
              const SizedBox(height: 20),
              Semantics(
                label: 'Search members by name',
                child: TextField(
                  controller: search,
                  maxLength: 80,
                  textCapitalization: TextCapitalization.words,
                  textInputAction: TextInputAction.search,
                  onSubmitted: (_) {
                    timer?.cancel();
                    load();
                  },
                  decoration: InputDecoration(
                    counterText: '',
                    prefixIcon: const Icon(CupertinoIcons.search, size: 21),
                    hintText: 'Search by name',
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
              ),
              const SizedBox(height: 24),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      query.isEmpty ? 'Explore members' : 'Search results',
                      style: theme.textTheme.titleLarge!.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  if (rows.isNotEmpty)
                    Text(
                      '${rows.length}${cursor == null ? '' : '+'} shown',
                      style: theme.textTheme.bodySmall!.copyWith(
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
            ],
          );
        }
        if (index <= rows.length) {
          final member = rows[index - 1];
          final id = member['userId'] as String?;
          final name = member['displayName'] as String? ?? 'HBN member';
          final headline = member['headline'] as String? ?? '';
          return Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: GroupSurface(
              child: ListTile(
                onTap: id == null
                    ? null
                    : () => openMember(context, widget.model, id),
                minVerticalPadding: 12,
                contentPadding: const EdgeInsets.symmetric(horizontal: 14),
                leading: id == null
                    ? Avatar(name)
                    : MemberPicture(
                        api: widget.model.api,
                        userId: id,
                        size: 46,
                      ),
                title: Text(
                  name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.titleMedium!.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                subtitle: headline.isEmpty
                    ? Text(
                        'View member profile',
                        style: theme.textTheme.bodySmall,
                      )
                    : Text(
                        headline,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.bodyMedium!.copyWith(
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                trailing: Icon(
                  CupertinoIcons.chevron_right,
                  size: 17,
                  color: colors.onSurfaceVariant,
                ),
              ),
            ),
          );
        }
        if (loading) return const Skeleton(LoadingShape.people);
        if (error != null) {
          return MemberStatus(
            'Couldn’t load members',
            icon: CupertinoIcons.exclamationmark_circle,
            detail: error,
            retry: () => load(),
          );
        }
        if (rows.isEmpty) {
          return MemberStatus(
            query.isEmpty ? 'No members to explore yet' : 'No matching members.',
            icon: CupertinoIcons.person_2,
            detail: query.isEmpty
                ? 'Check back as the network grows.'
                : 'Try another name or clear your search.',
          );
        }
        if (cursor != null) {
          return Center(
            child: TextButton(
              onPressed: () => load(more: true),
              child: const Text('Load more members'),
            ),
          );
        }
        return const SizedBox.shrink();
      },
    );
  }
}
