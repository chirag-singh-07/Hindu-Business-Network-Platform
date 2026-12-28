import 'dart:async';
import 'package:flutter/cupertino.dart';
import '../core/theme/app_theme.dart';
import '../core/member_widgets.dart';

import 'package:flutter/material.dart';
import '../network.dart';
import '../auth/session.dart';
import '../profile/profile_page.dart';
import '../profile/profile_photo.dart';
import '../profile/connections_page.dart';

class Directory extends StatefulWidget {
  final Timeline model;
  const Directory(this.model, {super.key});
  @override
  State<Directory> createState() => _DirectoryState();
}

class _DirectoryState extends State<Directory> {
  String query = '';
  String city = '', state = '';
  bool showFilters = false;
  int rev = 0;
  String? cursor, error;
  Timer? timer;
  final rows = <Json>[];
  bool loading = false;
  final connecting = <String>{};
  final cityInput = TextEditingController();
  final stateInput = TextEditingController();

  Future<void> requestConnection(Json member) async {
    final id = member['userId'] as String?;
    if (id == null || !connecting.add(id)) return;
    setState(() {});
    try {
      await widget.model.api.session.post('connections/requests', {
        'targetUserId': id,
      });
      if (mounted) setState(() => member['connection'] = 'outgoing');
    } on Problem catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => connecting.remove(id));
    }
  }

  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    search.dispose();
    cityInput.dispose();
    stateInput.dispose();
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
      final params = Uri(
        queryParameters: {
          'limit': '20',
          if (query.isNotEmpty) 'q': query,
          if (city.isNotEmpty) 'city': city,
          if (state.isNotEmpty) 'state': state,
          if (more && cursor != null) 'before': cursor!,
        },
      ).query;
      final page = await widget.model.api.session.get('directory?$params');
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

  void applyFilters() {
    final nextCity = cityInput.text.trim();
    final nextState = stateInput.text.trim();
    if (city == nextCity && state == nextState) return;
    setState(() {
      city = nextCity;
      state = nextState;
    });
    load();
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
              GroupSurface(
                child: ExpansionTile(
                  title: const Text('Filter by location'),
                  subtitle: city.isEmpty && state.isEmpty
                      ? const Text('City and state filters may require Premium')
                      : Text(
                          [
                            city,
                            state,
                          ].where((value) => value.isNotEmpty).join(', '),
                        ),
                  initiallyExpanded: showFilters,
                  onExpansionChanged: (value) => showFilters = value,
                  childrenPadding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                  children: [
                    TextField(
                      controller: cityInput,
                      maxLength: 80,
                      textCapitalization: TextCapitalization.words,
                      decoration: const InputDecoration(
                        labelText: 'City',
                        hintText: 'Enter a city',
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: stateInput,
                      maxLength: 80,
                      textCapitalization: TextCapitalization.words,
                      decoration: const InputDecoration(
                        labelText: 'State',
                        hintText: 'Enter a state',
                      ),
                    ),
                    Row(
                      children: [
                        TextButton(
                          onPressed: () {
                            cityInput.clear();
                            stateInput.clear();
                            applyFilters();
                          },
                          child: const Text('Clear'),
                        ),
                        const Spacer(),
                        FilledButton(
                          onPressed: applyFilters,
                          child: const Text('Apply filters'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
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
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      headline.isEmpty ? 'View member profile' : headline,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.bodyMedium!.copyWith(
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                    if (id != null) ...[
                      const SizedBox(height: 6),
                      TextButton.icon(
                        onPressed:
                            connecting.contains(id) ||
                                member['connection'] == 'outgoing' ||
                                member['connection'] == 'accepted'
                            ? null
                            : member['connection'] == 'incoming'
                            ? () => Navigator.push(
                                context,
                                CupertinoPageRoute<void>(
                                  builder: (_) => ConnectionsPage(widget.model),
                                ),
                              )
                            : () => requestConnection(member),
                        icon: Icon(
                          member['connection'] == null
                              ? CupertinoIcons.person_add
                              : CupertinoIcons.person_2,
                          size: 17,
                        ),
                        label: Text(switch (member['connection']) {
                          'incoming' => 'Respond to request',
                          'outgoing' => 'Requested',
                          'accepted' => 'Connected',
                          _ => 'Connect',
                        }),
                      ),
                    ],
                  ],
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
            query.isEmpty
                ? 'No members to explore yet'
                : 'No matching members.',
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
