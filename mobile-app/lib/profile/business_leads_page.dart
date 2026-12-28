import 'dart:math';

import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import '../auth/session.dart';
import '../core/member_widgets.dart';

String _newClientId() {
  final random = Random.secure();
  return List<int>.generate(
    16,
    (_) => random.nextInt(256),
  ).map((byte) => byte.toRadixString(16).padLeft(2, '0')).join();
}

class BusinessLeadsPage extends StatefulWidget {
  const BusinessLeadsPage(this.session, {super.key});
  final Session session;
  @override
  State<BusinessLeadsPage> createState() => _BusinessLeadsPageState();
}

class _BusinessLeadsPageState extends State<BusinessLeadsPage> {
  bool received = true, loading = false;
  List<Json>? rows;
  Json? stats;
  String? cursor, error, acting;
  int version = 0;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load({bool more = false}) async {
    if (loading && more) return;
    final request = ++version;
    setState(() {
      loading = true;
      error = null;
      if (!more) {
        rows = null;
        cursor = null;
      }
    });
    try {
      final query = more && cursor != null ? '?before=$cursor' : '';
      final page = await widget.session.get(
        'business-leads/${received ? 'received' : 'sent'}$query',
      );
      final counts = more
          ? stats
          : await widget.session.get('business-leads/stats');
      if (mounted && request == version) {
        setState(() {
          rows = [...?rows, ...(page['items'] as List).cast<Json>()];
          cursor = page['nextCursor'] as String?;
          stats = counts;
        });
      }
    } on Problem catch (e) {
      if (mounted && request == version) setState(() => error = e.message);
    } finally {
      if (mounted && request == version) setState(() => loading = false);
    }
  }

  void select(bool value) {
    if (received == value) return;
    setState(() => received = value);
    load();
  }

  Future<void> change(Json row, String status) async {
    if (acting != null) return;
    setState(() => acting = row['id'] as String);
    try {
      await widget.session.patchBody('business-leads/${row['id']}/status', {
        'status': status,
      });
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

  Future<void> create() async {
    final sent = await Navigator.push<bool>(
      context,
      CupertinoPageRoute(builder: (_) => _SendLead(widget.session)),
    );
    if (sent == true) {
      if (received) {
        select(false);
      } else {
        load();
      }
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Business leads'),
      actions: [
        IconButton(
          tooltip: 'Send lead',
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
                  'Introduce an opportunity to a connected member. Keep private contact details out of the description.',
                ),
                const SizedBox(height: 12),
                if (stats != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final entry in {
                          'Sent': stats!['sent'],
                          'Received': stats!['received'],
                          'Won (reported)': stats!['wonReported'],
                        }.entries)
                          Chip(
                            label: Text('${entry.key}: ${entry.value ?? 0}'),
                          ),
                      ],
                    ),
                  ),
                Wrap(
                  spacing: 8,
                  children: [
                    ChoiceChip(
                      label: const Text('Received'),
                      selected: received,
                      onSelected: (_) => select(true),
                    ),
                    ChoiceChip(
                      label: const Text('Sent'),
                      selected: !received,
                      onSelected: (_) => select(false),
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
                  const MemberStatus(
                    'No business leads yet',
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
                              row['title'] as String,
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              row['status'] as String,
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                            const SizedBox(height: 10),
                            Text(row['summary'] as String),
                            const SizedBox(height: 8),
                            Text(
                              ((row['history'] as List).cast<Json>())
                                  .map((event) => event['status'])
                                  .join(' → '),
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 8,
                              children: [
                                for (final status
                                    in received
                                        ? switch (row['status']) {
                                            'sent' => ['accepted', 'declined'],
                                            'accepted' => ['contacted', 'lost'],
                                            'contacted' => ['won', 'lost'],
                                            _ => <String>[],
                                          }
                                        : row['status'] == 'sent'
                                        ? ['withdrawn']
                                        : <String>[])
                                  OutlinedButton(
                                    onPressed: acting == null
                                        ? () => change(row, status)
                                        : null,
                                    child: Text(status),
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
                    child: const Text('More leads'),
                  ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class _SendLead extends StatefulWidget {
  const _SendLead(this.session);
  final Session session;
  @override
  State<_SendLead> createState() => _SendLeadState();
}

class _SendLeadState extends State<_SendLead> {
  final form = GlobalKey<FormState>();
  final title = TextEditingController(), summary = TextEditingController();
  List<Json>? connections;
  final names = <String, String>{};
  String? recipient, error;
  String? clientId;
  bool sending = false;
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    title.dispose();
    summary.dispose();
    super.dispose();
  }

  Future<void> load() async {
    try {
      final page = await widget.session.get('connections?limit=50');
      if (mounted) {
        setState(() => connections = (page['items'] as List).cast<Json>());
      }
      final peers = (page['items'] as List).cast<Json>();
      for (var offset = 0; offset < peers.length; offset += 10) {
        final batch = peers.skip(offset).take(10);
        final labels = await Future.wait(
          batch.map((row) async {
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

  Future<void> send() async {
    if (!form.currentState!.validate() || recipient == null) {
      setState(() => error = 'Choose a connected member.');
      return;
    }
    setState(() {
      sending = true;
      error = null;
    });
    try {
      clientId ??= _newClientId();
      await widget.session.post('business-leads', {
        'recipientId': recipient,
        'clientId': clientId,
        'title': title.text.trim(),
        'summary': summary.text.trim(),
      });
      if (mounted) Navigator.pop(context, true);
    } on Problem catch (e) {
      if (mounted) setState(() => error = e.message);
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Send a lead')),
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
                  'Choose an accepted connection. Share third-party contact details separately after they agree.',
                ),
                const SizedBox(height: 16),
                if (connections == null && error == null)
                  const Skeleton(LoadingShape.details)
                else
                  DropdownButtonFormField<String>(
                    initialValue: recipient,
                    decoration: const InputDecoration(
                      labelText: 'Connected member',
                    ),
                    items: [
                      for (final row in connections ?? <Json>[])
                        DropdownMenuItem(
                          value: row['otherMemberId'] as String,
                          child: Text(
                            names[row['otherMemberId']] ?? 'Connected member',
                          ),
                        ),
                    ],
                    onChanged: (value) => setState(() {
                      recipient = value;
                      clientId = null;
                    }),
                    validator: (value) =>
                        value == null ? 'Choose a member' : null,
                  ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: title,
                  onChanged: (_) => clientId = null,
                  maxLength: 120,
                  decoration: const InputDecoration(
                    labelText: 'Opportunity title',
                    hintText: 'e.g. Retail packaging supply opportunity',
                  ),
                  validator: (value) => (value?.trim().length ?? 0) < 8
                      ? 'Enter at least 8 characters'
                      : null,
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: summary,
                  onChanged: (_) => clientId = null,
                  maxLength: 1500,
                  minLines: 4,
                  maxLines: 8,
                  decoration: const InputDecoration(
                    labelText: 'Details',
                    hintText:
                        'Describe the opportunity without contact details',
                  ),
                  validator: (value) => (value?.trim().length ?? 0) < 20
                      ? 'Enter at least 20 characters'
                      : null,
                ),
                if (error != null)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    child: Text(
                      error!,
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                      ),
                    ),
                  ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: sending || connections?.isEmpty != false
                      ? null
                      : send,
                  child: Text(sending ? 'Sending…' : 'Send lead'),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
