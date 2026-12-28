import 'dart:math';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';

String _clientId() {
  final random = Random.secure();
  return List<int>.generate(
    16,
    (_) => random.nextInt(256),
  ).map((value) => value.toRadixString(16).padLeft(2, '0')).join();
}

class EducationPage extends StatefulWidget {
  const EducationPage(this.session, {super.key});
  final Session session;
  @override
  State<EducationPage> createState() => _EducationPageState();
}

class _EducationPageState extends State<EducationPage> {
  final title = TextEditingController(),
      hours = TextEditingController(),
      proof = TextEditingController();
  Json? progress;
  List<Json>? entries;
  DateTime? courseDate;
  String? error, message, pendingId;
  bool loading = false, sending = false;
  int version = 0;
  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    title.dispose();
    hours.dispose();
    proof.dispose();
    super.dispose();
  }

  Future<void> load() async {
    final request = ++version;
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final result = await Future.wait([
        widget.session.get('education/progress'),
        widget.session.get('education/me'),
      ]);
      if (mounted && request == version) {
        setState(() {
          progress = result[0];
          entries = (result[1]['items'] as List).cast<Json>();
        });
      }
    } on Problem catch (cause) {
      if (mounted && request == version) setState(() => error = cause.message);
    } finally {
      if (mounted && request == version) setState(() => loading = false);
    }
  }

  Future<void> pickDate() async {
    final now = DateTime.now();
    final chosen = await showDatePicker(
      context: context,
      initialDate: courseDate ?? now,
      firstDate: DateTime(now.year - 2, now.month, now.day),
      lastDate: now,
    );
    if (chosen != null && mounted) {
      setState(() {
        courseDate = chosen;
        pendingId = null;
      });
    }
  }

  Future<void> submit() async {
    final amount = int.tryParse(hours.text.trim());
    final link = proof.text.trim();
    if (title.text.trim().length < 8 ||
        title.text.trim().length > 160 ||
        courseDate == null ||
        amount == null ||
        amount < 1 ||
        amount > 10 ||
        (link.isNotEmpty && !link.startsWith('https://'))) {
      setState(
        () => message =
            'Enter a title, completion date, 1–10 hours and an HTTPS proof link if needed.',
      );
      return;
    }
    if (sending) return;
    setState(() {
      sending = true;
      message = null;
    });
    pendingId ??= _clientId();
    final day =
        '${courseDate!.year.toString().padLeft(4, '0')}-${courseDate!.month.toString().padLeft(2, '0')}-${courseDate!.day.toString().padLeft(2, '0')}';
    try {
      await widget.session.post('education', {
        'clientId': pendingId,
        'title': title.text.trim(),
        'courseDate': day,
        'hours': amount,
        if (link.isNotEmpty) 'proofUrl': link,
      });
      title.clear();
      hours.clear();
      proof.clear();
      courseDate = null;
      pendingId = null;
      if (mounted) {
        setState(
          () => message =
              'Course submitted for staff review. Credits appear after approval.',
        );
      }
      await load();
    } on Problem catch (cause) {
      if (mounted) setState(() => message = cause.message);
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Learning & credits')),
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
                  'HBN staff review attendance before awarding one internal credit per approved hour, up to ten per course.',
                ),
                const SizedBox(height: 12),
                if (loading && progress == null)
                  const Skeleton(LoadingShape.details)
                else if (error != null)
                  MemberStatus(
                    error!,
                    retry: load,
                    icon: CupertinoIcons.wifi_slash,
                  )
                else if (progress != null)
                  GroupSurface(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${progress!['credits']} approved credits',
                          style: Theme.of(context).textTheme.headlineSmall,
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${progress!['pending']} awaiting review · ${progress!['approved']} approved courses',
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Internal HBN activity measure, not an external certification.',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                const SizedBox(height: 20),
                Text(
                  'Submit course attendance',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 10),
                GroupSurface(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      TextField(
                        controller: title,
                        maxLength: 160,
                        textCapitalization: TextCapitalization.sentences,
                        onChanged: (_) => pendingId = null,
                        decoration: const InputDecoration(
                          labelText: 'Course title',
                          hintText: 'Business leadership workshop',
                        ),
                      ),
                      OutlinedButton(
                        onPressed: pickDate,
                        child: Text(
                          courseDate == null
                              ? 'Choose completion date'
                              : '${courseDate!.day}/${courseDate!.month}/${courseDate!.year}',
                        ),
                      ),
                      const SizedBox(height: 10),
                      TextField(
                        controller: hours,
                        keyboardType: TextInputType.number,
                        maxLength: 2,
                        onChanged: (_) => pendingId = null,
                        decoration: const InputDecoration(
                          labelText: 'Completed hours',
                          hintText: '1 to 10',
                        ),
                      ),
                      TextField(
                        controller: proof,
                        keyboardType: TextInputType.url,
                        maxLength: 2048,
                        onChanged: (_) => pendingId = null,
                        decoration: const InputDecoration(
                          labelText: 'Proof link (optional)',
                          hintText: 'https://example.org/certificate',
                        ),
                      ),
                      const SizedBox(height: 10),
                      FilledButton(
                        onPressed: sending ? null : submit,
                        child: Text(
                          sending ? 'Submitting…' : 'Submit for review',
                        ),
                      ),
                      if (message != null)
                        Padding(
                          padding: const EdgeInsets.only(top: 10),
                          child: Semantics(
                            liveRegion: true,
                            child: Text(message!),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 22),
                Text(
                  'My courses',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                const SizedBox(height: 10),
                if (loading && entries == null)
                  const Skeleton(LoadingShape.details)
                else if (entries?.isEmpty == true)
                  const MemberStatus(
                    'No courses submitted yet',
                    icon: CupertinoIcons.book,
                  )
                else
                  for (final entry in entries ?? <Json>[])
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: GroupSurface(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              entry['title'] as String,
                              style: Theme.of(context).textTheme.titleSmall,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${entry['hours']} hours · ${entry['status']}',
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                            if (entry['reviewReason'] is String)
                              Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: Text(
                                  'Staff note: ${entry['reviewReason']}',
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
