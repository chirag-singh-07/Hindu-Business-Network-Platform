import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import '../auth/session.dart';
import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';
import '../network.dart';
import 'profile_page.dart';
import 'profile_photo.dart';

class ConnectionsPage extends StatefulWidget {
  const ConnectionsPage(this.model, {super.key});

  final Timeline model;

  @override
  State<ConnectionsPage> createState() => _ConnectionsPageState();
}

class _ConnectionsPageState extends State<ConnectionsPage> {
  int tab = 0;
  final rows = <Json>[];
  final names = <String, Future<Json>>{};
  String? cursor;
  String? error;
  String? acting;
  bool loading = false;
  int revision = 0;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load({bool more = false}) async {
    if (loading && more) return;
    final request = ++revision;
    setState(() {
      loading = true;
      error = null;
      if (!more) {
        rows.clear();
        cursor = null;
      }
    });
    try {
      final suffix = Uri(
        queryParameters: {
          'limit': '20',
          if (tab < 2) 'direction': tab == 0 ? 'incoming' : 'outgoing',
          if (more && cursor != null) 'cursor': cursor!,
        },
      ).query;
      final path = tab == 2 ? 'connections' : 'connections/requests';
      final page = await widget.model.api.session.get('$path?$suffix');
      if (mounted && request == revision) {
        setState(() {
          rows.addAll((page['items'] as List).cast<Json>());
          cursor = page['nextCursor'] as String?;
        });
      }
    } on Problem catch (e) {
      if (mounted && request == revision) setState(() => error = e.message);
    } finally {
      if (mounted && request == revision) setState(() => loading = false);
    }
  }

  void select(int value) {
    if (value == tab) return;
    setState(() => tab = value);
    load();
  }

  Future<void> act(Json row, String action) async {
    final id = row['id'] as String;
    if (acting != null) return;
    if (action != 'accept') {
      final confirmed = await showCupertinoDialog<bool>(
        context: context,
        builder: (context) => CupertinoAlertDialog(
          title: Text(
            action == 'remove' ? 'Remove connection?' : 'Dismiss request?',
          ),
          actions: [
            CupertinoDialogAction(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Cancel'),
            ),
            CupertinoDialogAction(
              isDestructiveAction: true,
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Continue'),
            ),
          ],
        ),
      );
      if (confirmed != true || !mounted) return;
    }
    setState(() => acting = id);
    try {
      final session = widget.model.api.session;
      if (action == 'withdraw') {
        await session.delete('connections/$id/request');
      } else if (action == 'remove') {
        await session.delete('connections/$id');
      } else {
        await session.post('connections/$id/$action', {});
      }
      await load();
    } on Problem catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => acting = null);
    }
  }

  Widget item(Json row) {
    final id = row['otherMemberId'] as String;
    final waiting = acting == row['id'];
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: GroupSurface(
        padding: const EdgeInsets.all(14),
        child: Column(
          children: [
            FutureBuilder<Json>(
              future: names.putIfAbsent(
                id,
                () => widget.model.api.session.get('members/$id/profile'),
              ),
              builder: (context, snapshot) => ListTile(
                contentPadding: EdgeInsets.zero,
                leading: MemberPicture(
                  api: widget.model.api,
                  userId: id,
                  size: 46,
                ),
                title: Text(
                  snapshot.data?['displayName'] as String? ?? 'HBN member',
                ),
                subtitle: Text(
                  snapshot.data?['headline'] as String? ?? 'View profile',
                ),
                trailing: const Icon(CupertinoIcons.chevron_right, size: 18),
                onTap: () => openMember(context, widget.model, id),
              ),
            ),
            if (tab == 0)
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: waiting ? null : () => act(row, 'reject'),
                      child: const Text('Decline'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: FilledButton(
                      onPressed: waiting ? null : () => act(row, 'accept'),
                      child: const Text('Accept'),
                    ),
                  ),
                ],
              )
            else
              Align(
                alignment: Alignment.centerRight,
                child: TextButton(
                  onPressed: waiting
                      ? null
                      : () => act(row, tab == 1 ? 'withdraw' : 'remove'),
                  child: Text(
                    tab == 1 ? 'Withdraw request' : 'Remove connection',
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Connections')),
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 620),
          child: RefreshIndicator.adaptive(
            onRefresh: load,
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: EdgeInsets.all(
                HbnTheme.gutter(MediaQuery.sizeOf(context).width),
              ),
              children: [
                CupertinoSlidingSegmentedControl<int>(
                  groupValue: tab,
                  onValueChanged: (value) {
                    if (value != null) select(value);
                  },
                  children: const {
                    0: Padding(
                      padding: EdgeInsets.symmetric(horizontal: 5, vertical: 9),
                      child: Text('Incoming'),
                    ),
                    1: Padding(
                      padding: EdgeInsets.symmetric(horizontal: 5, vertical: 9),
                      child: Text('Sent'),
                    ),
                    2: Padding(
                      padding: EdgeInsets.symmetric(horizontal: 5, vertical: 9),
                      child: Text('Connected'),
                    ),
                  },
                ),
                const SizedBox(height: 18),
                if (loading && rows.isEmpty)
                  const Skeleton(LoadingShape.people)
                else if (error != null)
                  MemberStatus(
                    'Couldn’t load connections',
                    detail: error,
                    retry: load,
                    icon: CupertinoIcons.wifi_slash,
                  )
                else if (rows.isEmpty)
                  MemberStatus(
                    tab == 0
                        ? 'No incoming requests'
                        : tab == 1
                        ? 'No sent requests'
                        : 'No connections yet',
                    icon: CupertinoIcons.person_2,
                  )
                else ...[
                  for (final row in rows) item(row),
                  if (cursor != null)
                    OutlinedButton(
                      onPressed: loading ? null : () => load(more: true),
                      child: const Text('Load more'),
                    ),
                ],
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
