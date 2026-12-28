import 'dart:math';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';

String _requestId() {
  final random = Random.secure();
  return List<int>.generate(
    16,
    (_) => random.nextInt(256),
  ).map((byte) => byte.toRadixString(16).padLeft(2, '0')).join();
}

String _iso(DateTime date) =>
    DateTime(date.year, date.month, date.day, 12).toUtc().toIso8601String();

class NetworkingPage extends StatefulWidget {
  const NetworkingPage(this.session, {super.key});
  final Session session;
  @override
  State<NetworkingPage> createState() => _NetworkingPageState();
}

class _NetworkingPageState extends State<NetworkingPage> {
  bool dealsTab = false, loading = false;
  List<Json>? rows;
  Json? stats;
  String? cursor, error, acting;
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
        rows = null;
        cursor = null;
      }
    });
    try {
      final page = await widget.session.get(
        'networking/${dealsTab ? 'deals' : 'meetings'}${more && cursor != null ? '?before=$cursor' : ''}',
      );
      final counts = more
          ? stats
          : await widget.session.get('networking/stats');
      if (mounted && request == revision) {
        setState(() {
          rows = [...?rows, ...(page['items'] as List).cast<Json>()];
          cursor = page['nextCursor'] as String?;
          stats = counts;
        });
      }
    } on Problem catch (e) {
      if (mounted && request == revision) setState(() => error = e.message);
    } finally {
      if (mounted && request == revision) setState(() => loading = false);
    }
  }

  void select(bool value) {
    if (dealsTab == value) return;
    setState(() => dealsTab = value);
    load();
  }

  Future<void> create() async {
    final done = await Navigator.push<bool>(
      context,
      CupertinoPageRoute(
        builder: (_) => dealsTab
            ? _DealEditor(widget.session)
            : _MeetingEditor(widget.session),
      ),
    );
    if (done == true) load();
  }

  Future<void> act(String path, Json body, {bool post = false}) async {
    if (acting != null) return;
    setState(() => acting = path);
    try {
      if (post) {
        await widget.session.post(path, body);
      } else {
        await widget.session.patchBody(path, body);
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

  Future<void> reverse(Json row) async {
    var reason = '';
    final result = await showCupertinoDialog<String>(
      context: context,
      builder: (ctx) => CupertinoAlertDialog(
        title: const Text('Reverse confirmed record?'),
        content: Column(
          children: [
            const SizedBox(height: 10),
            const Text(
              'This removes the amount from your totals. You can submit a corrected record afterward.',
            ),
            const SizedBox(height: 10),
            CupertinoTextField(
              placeholder: 'Reason, at least 8 characters',
              maxLength: 500,
              onChanged: (value) => reason = value,
            ),
          ],
        ),
        actions: [
          CupertinoDialogAction(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          CupertinoDialogAction(
            isDestructiveAction: true,
            onPressed: () => Navigator.pop(ctx, reason.trim()),
            child: const Text('Reverse'),
          ),
        ],
      ),
    );
    if (result == null) return;
    if (result.length < 8) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Enter a reason of at least 8 characters.'),
          ),
        );
      }
      return;
    }
    await act('networking/deals/${row['id']}/reverse', {
      'reason': result,
    }, post: true);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Networking activity'),
      actions: [
        IconButton(
          tooltip: dealsTab ? 'Record closed business' : 'Record meeting',
          icon: const Icon(CupertinoIcons.add),
          onPressed: create,
        ),
      ],
    ),
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 640),
          child: RefreshIndicator.adaptive(
            onRefresh: load,
            child: ListView(
              padding: const EdgeInsets.all(18),
              children: [
                const Text(
                  'Meetings and closed business count only after the other member confirms. Amounts stay private to both members and staff.',
                ),
                const SizedBox(height: 12),
                if (stats != null)
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      Chip(
                        label: Text(
                          'Meetings: ${stats!['confirmedMeetings'] ?? 0}',
                        ),
                      ),
                      Chip(
                        label: Text('Deals: ${stats!['confirmedDeals'] ?? 0}'),
                      ),
                      Chip(
                        label: Text(
                          'Your revenue: ₹${((stats!['confirmedAmountMinor'] as num? ?? 0) / 100).toStringAsFixed(2)}',
                        ),
                      ),
                    ],
                  ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  children: [
                    ChoiceChip(
                      label: const Text('One-to-ones'),
                      selected: !dealsTab,
                      onSelected: (_) => select(false),
                    ),
                    ChoiceChip(
                      label: const Text('Closed business'),
                      selected: dealsTab,
                      onSelected: (_) => select(true),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                if (loading && rows == null)
                  const Skeleton(LoadingShape.details)
                else if (error != null)
                  MemberStatus(
                    error!,
                    retry: load,
                    icon: CupertinoIcons.wifi_slash,
                  )
                else if (rows?.isEmpty == true)
                  MemberStatus(
                    dealsTab
                        ? 'No closed-business records yet'
                        : 'No meetings yet',
                    icon: CupertinoIcons.tray,
                  )
                else
                  for (final row in rows ?? <Json>[])
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: GroupSurface(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              dealsTab
                                  ? '₹${((row['amountMinor'] as num) / 100).toStringAsFixed(2)}'
                                  : row['topic'] as String,
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${row['status']} · ${(dealsTab ? row['occurredAt'] : row['happenedAt']).toString().split('T').first}',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 8,
                              children: [
                                if (row['status'] == 'pending' &&
                                    (dealsTab
                                            ? row['referrerId']
                                            : row['peerId']) ==
                                        widget.session.userId) ...[
                                  FilledButton(
                                    onPressed: acting == null
                                        ? () => act(
                                            'networking/${dealsTab ? 'deals' : 'meetings'}/${row['id']}/status',
                                            {'status': 'confirmed'},
                                          )
                                        : null,
                                    child: const Text('Confirm'),
                                  ),
                                  OutlinedButton(
                                    onPressed: acting == null
                                        ? () => act(
                                            'networking/${dealsTab ? 'deals' : 'meetings'}/${row['id']}/status',
                                            {'status': 'declined'},
                                          )
                                        : null,
                                    child: const Text('Decline'),
                                  ),
                                ] else if (row['status'] == 'pending')
                                  OutlinedButton(
                                    onPressed: acting == null
                                        ? () => act(
                                            'networking/${dealsTab ? 'deals' : 'meetings'}/${row['id']}/status',
                                            {'status': 'withdrawn'},
                                          )
                                        : null,
                                    child: const Text('Withdraw'),
                                  ),
                                if (dealsTab && row['status'] == 'confirmed')
                                  OutlinedButton(
                                    onPressed: acting == null
                                        ? () => reverse(row)
                                        : null,
                                    child: const Text('Reverse record'),
                                  ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                if (cursor != null)
                  OutlinedButton(
                    onPressed: loading ? null : () => load(more: true),
                    child: const Text('More records'),
                  ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class _MeetingEditor extends StatefulWidget {
  const _MeetingEditor(this.session);
  final Session session;
  @override
  State<_MeetingEditor> createState() => _MeetingEditorState();
}

class _MeetingEditorState extends State<_MeetingEditor> {
  final form = GlobalKey<FormState>();
  final topic = TextEditingController();
  List<Json>? peers;
  final names = <String, String>{};
  String? peer, error, clientId;
  DateTime? day;
  bool busy = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    topic.dispose();
    super.dispose();
  }

  Future<void> load() async {
    try {
      final page = await widget.session.get('connections?limit=50');
      final values = (page['items'] as List).cast<Json>();
      if (mounted) setState(() => peers = values);
      for (var offset = 0; offset < values.length; offset += 10) {
        final labels = await Future.wait(
          values.skip(offset).take(10).map((row) async {
            final id = row['otherMemberId'] as String;
            try {
              final profile = await widget.session.get('members/$id/profile');
              return MapEntry(
                id,
                profile['displayName'] as String? ?? 'Connected member',
              );
            } catch (_) {
              return MapEntry(id, 'Connected member');
            }
          }),
        );
        if (!mounted) return;
        setState(() => names.addEntries(labels));
      }
    } on Problem catch (e) {
      if (mounted) setState(() => error = e.message);
    }
  }

  Future<void> pickDay() async {
    final selected = await showDatePicker(
      context: context,
      initialDate: day ?? DateTime.now(),
      firstDate: DateTime.now().subtract(const Duration(days: 365)),
      lastDate: DateTime.now(),
    );
    if (selected != null) {
      setState(() {
        day = selected;
        clientId = null;
      });
    }
  }

  Future<void> send() async {
    if (!form.currentState!.validate() || peer == null || day == null) {
      setState(() => error = 'Choose a member and meeting date.');
      return;
    }
    setState(() {
      busy = true;
      error = null;
    });
    try {
      clientId ??= _requestId();
      await widget.session.post('networking/meetings', {
        'clientId': clientId,
        'peerId': peer,
        'topic': topic.text.trim(),
        'happenedAt': _iso(day!),
      });
      if (mounted) Navigator.pop(context, true);
    } on Problem catch (e) {
      if (mounted) setState(() => error = e.message);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Record one-to-one')),
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 600),
          child: Form(
            key: form,
            child: ListView(
              padding: const EdgeInsets.all(20),
              children: [
                const Text(
                  'The other member must confirm this meeting before it counts.',
                ),
                const SizedBox(height: 18),
                if (peers == null && error == null)
                  const Skeleton(LoadingShape.details)
                else
                  DropdownButtonFormField<String>(
                    initialValue: peer,
                    decoration: const InputDecoration(
                      labelText: 'Connected member',
                    ),
                    items: [
                      for (final row in peers ?? <Json>[])
                        DropdownMenuItem(
                          value: row['otherMemberId'] as String,
                          child: Text(
                            names[row['otherMemberId']] ?? 'Connected member',
                          ),
                        ),
                    ],
                    onChanged: (value) => setState(() {
                      peer = value;
                      clientId = null;
                    }),
                    validator: (value) =>
                        value == null ? 'Choose a member' : null,
                  ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: topic,
                  onChanged: (_) => clientId = null,
                  maxLength: 160,
                  decoration: const InputDecoration(
                    labelText: 'Discussion topic',
                    hintText: 'What did you discuss?',
                  ),
                  validator: (value) => (value?.trim().length ?? 0) < 8
                      ? 'Enter at least 8 characters'
                      : null,
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: pickDay,
                  child: Text(
                    day == null
                        ? 'Choose meeting date'
                        : 'Meeting date: ${day!.day}/${day!.month}/${day!.year}',
                  ),
                ),
                if (error != null)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    child: Text(
                      error!,
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                      ),
                    ),
                  ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: busy || peers?.isEmpty != false ? null : send,
                  child: Text(busy ? 'Sending…' : 'Request confirmation'),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class _DealEditor extends StatefulWidget {
  const _DealEditor(this.session);
  final Session session;
  @override
  State<_DealEditor> createState() => _DealEditorState();
}

class _DealEditorState extends State<_DealEditor> {
  final form = GlobalKey<FormState>();
  final amount = TextEditingController();
  List<Json>? leads;
  String? lead, error, clientId;
  DateTime? day;
  bool busy = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    amount.dispose();
    super.dispose();
  }

  Future<void> load() async {
    try {
      final page = await widget.session.get('business-leads/received');
      if (mounted) {
        setState(
          () => leads = (page['items'] as List)
              .cast<Json>()
              .where((row) => row['status'] == 'won')
              .toList(),
        );
      }
    } on Problem catch (e) {
      if (mounted) setState(() => error = e.message);
    }
  }

  Future<void> pickDay() async {
    final selected = await showDatePicker(
      context: context,
      initialDate: day ?? DateTime.now(),
      firstDate: DateTime.now().subtract(const Duration(days: 365)),
      lastDate: DateTime.now(),
    );
    if (selected != null) {
      setState(() {
        day = selected;
        clientId = null;
      });
    }
  }

  int? get minor {
    final value = amount.text.trim();
    if (!RegExp(r'^\d{1,10}(?:\.\d{1,2})?$').hasMatch(value)) return null;
    final parts = value.split('.');
    final result =
        int.parse(parts[0]) * 100 +
        int.parse(parts.length > 1 ? parts[1].padRight(2, '0') : '0');
    return result >= 100 && result <= 1000000000000 ? result : null;
  }

  Future<void> send() async {
    if (!form.currentState!.validate() || lead == null || day == null) {
      setState(() => error = 'Choose a won lead and deal date.');
      return;
    }
    setState(() {
      busy = true;
      error = null;
    });
    try {
      clientId ??= _requestId();
      await widget.session.post('networking/deals', {
        'clientId': clientId,
        'leadId': lead,
        'amountMinor': minor,
        'occurredAt': _iso(day!),
      });
      if (mounted) Navigator.pop(context, true);
    } on Problem catch (e) {
      if (mounted) setState(() => error = e.message);
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Record closed business')),
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 600),
          child: Form(
            key: form,
            child: ListView(
              padding: const EdgeInsets.all(20),
              children: [
                const Text(
                  'Choose a lead you marked won. Enter revenue before tax. The referrer must confirm the amount before it counts.',
                ),
                const SizedBox(height: 18),
                if (leads == null && error == null)
                  const Skeleton(LoadingShape.details)
                else
                  DropdownButtonFormField<String>(
                    initialValue: lead,
                    decoration: const InputDecoration(labelText: 'Won lead'),
                    items: [
                      for (final row in leads ?? <Json>[])
                        DropdownMenuItem(
                          value: row['id'] as String,
                          child: Text(row['title'] as String),
                        ),
                    ],
                    onChanged: (value) => setState(() {
                      lead = value;
                      clientId = null;
                    }),
                    validator: (value) =>
                        value == null ? 'Choose a won lead' : null,
                  ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: amount,
                  onChanged: (_) => clientId = null,
                  keyboardType: const TextInputType.numberWithOptions(
                    decimal: true,
                  ),
                  decoration: const InputDecoration(
                    labelText: 'Revenue before tax (₹)',
                    hintText: 'e.g. 5000.00',
                  ),
                  validator: (_) => minor == null
                      ? 'Enter a valid amount of at least ₹1'
                      : null,
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: pickDay,
                  child: Text(
                    day == null
                        ? 'Choose deal date'
                        : 'Deal date: ${day!.day}/${day!.month}/${day!.year}',
                  ),
                ),
                if (error != null)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    child: Text(
                      error!,
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                      ),
                    ),
                  ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: busy || leads?.isEmpty != false ? null : send,
                  child: Text(busy ? 'Sending…' : 'Request confirmation'),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
