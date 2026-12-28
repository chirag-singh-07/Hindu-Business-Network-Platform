import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import '../auth/session.dart';
import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';

class ReviewsPage extends StatefulWidget {
  const ReviewsPage(this.session, this.memberId, {super.key});

  final Session session;
  final String memberId;

  @override
  State<ReviewsPage> createState() => _ReviewsPageState();
}

class _ReviewsPageState extends State<ReviewsPage> {
  final rows = <Json>[];
  String? cursor;
  String? error;
  bool loading = false;
  bool saving = false;
  num? average;
  int count = 0;
  int revision = 0;

  bool get mine => widget.memberId == widget.session.userId;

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
      final query = Uri(
        queryParameters: {
          'limit': '20',
          if (more && cursor != null) 'before': cursor!,
        },
      ).query;
      final page = await widget.session.get(
        'reviews/${widget.memberId}?$query',
      );
      if (mounted && request == revision) {
        setState(() {
          rows.addAll((page['items'] as List).cast<Json>());
          cursor = page['nextCursor'] as String?;
          average = page['average'] as num?;
          count = page['count'] as int? ?? rows.length;
        });
      }
    } on Problem catch (e) {
      if (mounted && request == revision) setState(() => error = e.message);
    } finally {
      if (mounted && request == revision) setState(() => loading = false);
    }
  }

  Future<void> write() async {
    var reviewText = '';
    final form = GlobalKey<FormState>();
    var rating = 5;
    final result = await showModalBottomSheet<(int, String)>(
      context: context,
      isScrollControlled: true,
      builder: (context) => StatefulBuilder(
        builder: (context, setSheet) => SafeArea(
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              20,
              20,
              20,
              MediaQuery.viewInsetsOf(context).bottom + 20,
            ),
            child: Form(
              key: form,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Write a member review',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Reviews are for members you have connected with.',
                  ),
                  const SizedBox(height: 16),
                  DropdownButtonFormField<int>(
                    initialValue: rating,
                    decoration: const InputDecoration(labelText: 'Rating'),
                    items: [
                      for (var value = 1; value <= 5; value++)
                        DropdownMenuItem(
                          value: value,
                          child: Text('$value of 5 stars'),
                        ),
                    ],
                    onChanged: (value) {
                      if (value != null) setSheet(() => rating = value);
                    },
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    onChanged: (value) => reviewText = value,
                    maxLength: 1000,
                    minLines: 3,
                    maxLines: 5,
                    decoration: const InputDecoration(
                      labelText: 'Your review',
                      hintText: 'Describe your experience working together',
                    ),
                    validator: (value) => value == null || value.trim().isEmpty
                        ? 'Write a review before submitting.'
                        : null,
                  ),
                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: () {
                      if (form.currentState!.validate()) {
                        Navigator.pop(context, (rating, reviewText.trim()));
                      }
                    },
                    child: const Text('Publish review'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    if (result == null || !mounted) return;
    setState(() => saving = true);
    try {
      await widget.session.post('reviews/${widget.memberId}', {
        'rating': result.$1,
        'text': result.$2,
      });
      await load();
    } on Problem catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  Future<void> remove(Json row) async {
    if (saving) return;
    final confirmed = await showCupertinoDialog<bool>(
      context: context,
      builder: (context) => CupertinoAlertDialog(
        title: const Text('Remove your review?'),
        actions: [
          CupertinoDialogAction(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          CupertinoDialogAction(
            isDestructiveAction: true,
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    setState(() => saving = true);
    try {
      await widget.session.delete('reviews/${row['id']}');
      await load();
    } on Problem catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.message)));
      }
    } finally {
      if (mounted) setState(() => saving = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Member reviews')),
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
                if (average != null)
                  Text(
                    '${average!.toStringAsFixed(1)} / 5 · $count reviews',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                if (!mine) ...[
                  const SizedBox(height: 10),
                  FilledButton.icon(
                    onPressed: saving ? null : write,
                    icon: const Icon(CupertinoIcons.pencil),
                    label: const Text('Write a review'),
                  ),
                ],
                const SizedBox(height: 18),
                if (loading && rows.isEmpty)
                  const Skeleton(LoadingShape.details)
                else if (error != null)
                  MemberStatus(
                    'Couldn’t load reviews',
                    detail: error,
                    retry: load,
                    icon: CupertinoIcons.wifi_slash,
                  )
                else if (rows.isEmpty)
                  const MemberStatus(
                    'No reviews yet',
                    icon: CupertinoIcons.star,
                  )
                else ...[
                  for (final row in rows)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: GroupSurface(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Text(
                              '${row['rating']} / 5 stars',
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: 6),
                            Text(row['text'] as String? ?? ''),
                            if (row['mine'] == true)
                              Align(
                                alignment: Alignment.centerRight,
                                child: TextButton(
                                  onPressed: saving ? null : () => remove(row),
                                  child: const Text('Remove my review'),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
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
