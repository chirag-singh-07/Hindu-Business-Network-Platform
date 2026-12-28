import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';

String _eventTime(String value) {
  final date = DateTime.parse(value).toLocal();
  return '${date.day}/${date.month}/${date.year} ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
}

Uri publicCityEventUrl(String eventId) =>
    Uri.https('hindubusinessnetwork.in', '/events/$eventId');

class CityGroupsPage extends StatefulWidget {
  const CityGroupsPage(this.session, {super.key});
  final Session session;
  @override
  State<CityGroupsPage> createState() => _CityGroupsPageState();
}

class _CityGroupsPageState extends State<CityGroupsPage> {
  final city = TextEditingController(), state = TextEditingController();
  List<Json>? groups;
  List<Json> registrations = [];
  Set<String> joined = {};
  String? cursor, error, acting;
  String cityFilter = '', stateFilter = '';
  bool loading = false;
  int revision = 0;
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    city.dispose();
    state.dispose();
    super.dispose();
  }

  Future<void> load({bool more = false}) async {
    if (loading && more) return;
    final request = ++revision;
    setState(() {
      loading = true;
      error = null;
      if (!more) {
        groups = null;
        cursor = null;
      }
    });
    try {
      final query = Uri(
        queryParameters: {
          if (cityFilter.isNotEmpty) 'city': cityFilter,
          if (stateFilter.isNotEmpty) 'state': stateFilter,
          if (more && cursor != null) 'before': cursor!,
        },
      ).query;
      final results = await Future.wait([
        widget.session.get('city-groups/public?$query'),
        widget.session.get('city-groups/me'),
        widget.session.get('city-groups/me/rsvps'),
      ]);
      if (mounted && request == revision) {
        setState(() {
          groups = [...?groups, ...(results[0]['items'] as List).cast<Json>()];
          cursor = results[0]['nextCursor'] as String?;
          joined = (results[1]['items'] as List)
              .cast<Json>()
              .map((row) => (row['group'] as Json?)?['id'] as String?)
              .whereType<String>()
              .toSet();
          registrations = (results[2]['items'] as List).cast<Json>();
        });
      }
    } on Problem catch (e) {
      if (mounted && request == revision) setState(() => error = e.message);
    } finally {
      if (mounted && request == revision) setState(() => loading = false);
    }
  }

  void search() {
    setState(() {
      cityFilter = city.text.trim();
      stateFilter = state.text.trim();
    });
    load();
  }

  Future<void> join(Json group) async {
    final id = group['id'] as String;
    if (acting != null) return;
    setState(() => acting = id);
    try {
      if (joined.contains(id)) {
        await widget.session.delete('city-groups/$id/join');
      } else {
        await widget.session.post('city-groups/$id/join', {});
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

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('City groups & events')),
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
                  'Meet members in open city groups. These are not exclusive chapters. Visitors register with a free verified HBN account.',
                ),
                const SizedBox(height: 14),
                if (registrations.isNotEmpty) ...[
                  Text(
                    'My event registrations',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 8),
                  for (final registration in registrations)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: GroupSurface(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              (registration['event'] as Json?)?['title']
                                      as String? ??
                                  'Event unavailable',
                              style: Theme.of(context).textTheme.titleSmall,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              (registration['event'] as Json?)?['status'] ==
                                      'cancelled'
                                  ? 'Event cancelled'
                                  : registration['status'] == 'attended'
                                  ? 'Attended'
                                  : 'Registered',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                          ],
                        ),
                      ),
                    ),
                  const SizedBox(height: 12),
                ],
                TextField(
                  controller: city,
                  textInputAction: TextInputAction.next,
                  maxLength: 80,
                  decoration: const InputDecoration(
                    labelText: 'City',
                    hintText: 'e.g. Jaipur',
                  ),
                ),
                TextField(
                  controller: state,
                  textInputAction: TextInputAction.search,
                  onSubmitted: (_) => search(),
                  maxLength: 80,
                  decoration: const InputDecoration(
                    labelText: 'State',
                    hintText: 'e.g. Rajasthan',
                  ),
                ),
                FilledButton(
                  onPressed: search,
                  child: const Text('Find groups'),
                ),
                const SizedBox(height: 18),
                if (loading && groups == null)
                  const Skeleton(LoadingShape.details)
                else if (error != null)
                  MemberStatus(
                    error!,
                    retry: load,
                    icon: CupertinoIcons.wifi_slash,
                  )
                else if (groups?.isEmpty == true)
                  const MemberStatus(
                    'No city groups found',
                    icon: CupertinoIcons.map_pin,
                  )
                else
                  for (final group in groups ?? <Json>[])
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: GroupSurface(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              group['title'] as String,
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${group['city']}, ${group['state']}',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                            const SizedBox(height: 8),
                            Text(group['description'] as String),
                            const SizedBox(height: 12),
                            Wrap(
                              spacing: 8,
                              children: [
                                FilledButton(
                                  onPressed: () => Navigator.push<void>(
                                    context,
                                    CupertinoPageRoute(
                                      builder: (_) =>
                                          CityEventsPage(widget.session, group),
                                    ),
                                  ),
                                  child: const Text('View events'),
                                ),
                                OutlinedButton(
                                  onPressed: acting == null
                                      ? () => join(group)
                                      : null,
                                  child: Text(
                                    joined.contains(group['id'])
                                        ? 'Leave group'
                                        : 'Join group',
                                  ),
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
                    child: const Text('More groups'),
                  ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class CityEventsPage extends StatefulWidget {
  const CityEventsPage(this.session, this.group, {super.key});
  final Session session;
  final Json group;
  @override
  State<CityEventsPage> createState() => _CityEventsPageState();
}

class _CityEventsPageState extends State<CityEventsPage> {
  List<Json>? events;
  Set<String> registered = {};
  String? cursor, error, acting;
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
        events = null;
        cursor = null;
      }
    });
    try {
      final results = await Future.wait([
        widget.session.get(
          'city-groups/public/${widget.group['id']}/events${more && cursor != null ? '?before=$cursor' : ''}',
        ),
        widget.session.get('city-groups/me/rsvps'),
      ]);
      if (mounted && request == revision) {
        setState(() {
          events = [...?events, ...(results[0]['items'] as List).cast<Json>()];
          cursor = results[0]['nextCursor'] as String?;
          registered = (results[1]['items'] as List)
              .cast<Json>()
              .where(
                (row) =>
                    row['status'] == 'going' || row['status'] == 'attended',
              )
              .map((row) => row['eventId'] as String)
              .toSet();
        });
      }
    } on Problem catch (e) {
      if (mounted && request == revision) setState(() => error = e.message);
    } finally {
      if (mounted && request == revision) setState(() => loading = false);
    }
  }

  Future<void> rsvp(Json event) async {
    final id = event['id'] as String;
    if (acting != null) return;
    setState(() => acting = id);
    try {
      if (registered.contains(id)) {
        await widget.session.delete('city-groups/events/$id/rsvp');
      } else {
        await widget.session.post('city-groups/events/$id/rsvp', {});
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

  Future<void> shareEvent(Json event) async {
    final url = publicCityEventUrl(event['id'] as String);
    final invite = Uri.https('wa.me', '/', {
      'text': '${event['title']} — $url',
    });
    try {
      if (!await launchUrl(invite, mode: LaunchMode.externalApplication)) {
        throw StateError('Sharing unavailable');
      }
    } catch (_) {
      await Clipboard.setData(ClipboardData(text: '$url'));
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(const SnackBar(content: Text('Event link copied')));
      }
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(widget.group['title'] as String)),
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 640),
          child: RefreshIndicator.adaptive(
            onRefresh: load,
            child: ListView(
              padding: const EdgeInsets.all(18),
              children: [
                Text(
                  '${widget.group['city']}, ${widget.group['state']}',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 8),
                Text(widget.group['description'] as String),
                const SizedBox(height: 18),
                if (loading && events == null)
                  const Skeleton(LoadingShape.details)
                else if (error != null)
                  MemberStatus(
                    error!,
                    retry: load,
                    icon: CupertinoIcons.wifi_slash,
                  )
                else if (events?.isEmpty == true)
                  const MemberStatus(
                    'No upcoming events yet',
                    icon: CupertinoIcons.calendar,
                  )
                else
                  for (final event in events ?? <Json>[])
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: GroupSurface(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              event['title'] as String,
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${_eventTime(event['startsAt'] as String)} · ${event['venue']}',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                            const SizedBox(height: 10),
                            Text(event['description'] as String),
                            const SizedBox(height: 8),
                            Text(
                              '${event['rsvpCount']} of ${event['capacity']} places reserved',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                            const SizedBox(height: 10),
                            OutlinedButton(
                              onPressed:
                                  acting != null ||
                                      (!registered.contains(event['id']) &&
                                          (event['rsvpCount'] as int) >=
                                              (event['capacity'] as int))
                                  ? null
                                  : () => rsvp(event),
                              child: Text(
                                registered.contains(event['id'])
                                    ? 'Cancel registration'
                                    : (event['rsvpCount'] as int) >=
                                          (event['capacity'] as int)
                                    ? 'Event full'
                                    : 'Register for event',
                              ),
                            ),
                            OutlinedButton(
                              onPressed: () => shareEvent(event),
                              child: const Text('Invite via WhatsApp'),
                            ),
                          ],
                        ),
                      ),
                    ),
                if (cursor != null)
                  OutlinedButton(
                    onPressed: loading ? null : () => load(more: true),
                    child: const Text('More events'),
                  ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
