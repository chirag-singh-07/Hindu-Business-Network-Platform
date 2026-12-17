import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';
import '../network.dart';
import 'profile_page.dart';

class PeoplePage extends StatefulWidget {
  const PeoplePage(this.model, {required this.followers, super.key});
  final Timeline model;
  final bool followers;
  @override
  State<PeoplePage> createState() => _PeopleState();
}

class _PeopleState extends State<PeoplePage> {
  final rows = <String, Json>{};
  String? cursor;
  bool loading = false, failed = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load({bool more = false}) async {
    if (loading) return;
    setState(() {
      loading = true;
      failed = false;
    });
    try {
      final params = Uri(
        queryParameters: {'limit': '30', if (more) 'before': ?cursor},
      ).query;
      final page = await widget.model.api.session.get(
        "${widget.followers ? 'followers' : 'following'}?$params",
      );
      if (!mounted) return;
      if (!more) rows.clear();
      for (final item in (page['items'] as List).cast<Json>()) {
        rows[item['userId']] = item;
      }
      cursor = page['nextCursor'];
    } catch (_) {
      failed = true;
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final list = rows.values.toList();
    return Scaffold(
      appBar: AppBar(title: Text(widget.followers ? 'Followers' : 'Following')),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 620),
            child: RefreshIndicator.adaptive(
              onRefresh: load,
              child: ListView.builder(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(16),
                itemCount: list.length + 1,
                itemBuilder: (_, i) {
                  if (i == list.length) {
                    if (loading) return const Skeleton(LoadingShape.people);
                    if (failed) {
                      return MemberStatus(
                        'Couldn’t load members',
                        icon: CupertinoIcons.wifi_slash,
                        retry: () => load(more: cursor != null),
                      );
                    }
                    if (cursor != null) {
                      return TextButton(
                        onPressed: () => load(more: true),
                        child: const Text('Load more'),
                      );
                    }
                    if (list.isEmpty) {
                      return MemberStatus(
                        widget.followers
                            ? 'No followers yet'
                            : 'You’re not following anyone yet',
                        icon: CupertinoIcons.person_2,
                      );
                    }
                    return const SizedBox.shrink();
                  }
                  final member = list[i];
                  return ListTile(
                    leading: Avatar(member['displayName']),
                    title: Text(member['displayName']),
                    subtitle: Text(member['headline'] ?? ''),
                    trailing: const Icon(
                      CupertinoIcons.chevron_right,
                      size: 16,
                    ),
                    onTap: () =>
                        openMember(context, widget.model, member['userId']),
                  );
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}
