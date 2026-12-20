import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';

class RequirementsPage extends StatefulWidget {
  const RequirementsPage(this.session, {super.key});
  final Session session;
  @override State<RequirementsPage> createState() => _RequirementsPageState();
}
class _RequirementsPageState extends State<RequirementsPage> {
  List<Json>? items;
  bool mine = false, loading = false;
  String? error;
  String? cursor;
  String kind = '';
  int requestVersion = 0;
  @override void initState() { super.initState(); load(); }
  Future<void> load({bool more = false}) async {
    if (loading && more) return;
    final version = ++requestVersion;
    setState(() { loading = true; error = null; if (!more) { items = null; cursor = null; } });
    try {
      final query = Uri(queryParameters: {if (kind.isNotEmpty && !mine) 'kind': kind, if (more && cursor != null) 'before': cursor}).query;
      final page = await widget.session.get('requirements/${mine ? 'mine' : 'public'}?$query');
      if (mounted && version == requestVersion) setState(() { items = [...?items, ...(page['items'] as List).cast<Json>()]; cursor = page['nextCursor'] as String?; });
    } catch (_) { if (mounted && version == requestVersion) setState(() => error = 'Could not load requirements.'); }
    finally { if (mounted && version == requestVersion) setState(() => loading = false); }
  }
  void filter({bool? own, String? type}) { setState(() { if (own != null) mine = own; if (type != null) kind = type; }); load(); }
  Future<void> create() async {
    final result = await Navigator.push<bool>(context, CupertinoPageRoute(builder: (_) => _RequirementEditor(widget.session)));
    if (result == true) { filter(own: true); }
  }
  Future<void> respond(Json item) async {
    final controller = TextEditingController();
    final sent = await showCupertinoModalPopup<bool>(context: context, builder: (ctx) => CupertinoActionSheet(
      title: Text(item['title'] as String),
      message: Material(child: Padding(padding: const EdgeInsets.all(12), child: TextField(controller: controller, minLines: 3, maxLines: 6, maxLength: 2000, decoration: const InputDecoration(labelText: 'Private response', hintText: 'Explain how you can help')))),
      actions: [CupertinoActionSheetAction(onPressed: () => Navigator.pop(ctx, true), child: const Text('Send response'))],
      cancelButton: CupertinoActionSheetAction(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
    ));
    if (sent == true) {
      try {
        await widget.session.post('requirements/${item['id']}/responses', {'message': controller.text.trim()});
        if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Response sent privately')));
      } on Problem catch (e) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message))); }
    }
    controller.dispose();
  }
  Future<void> close(Json item) async {
    try { await widget.session.patch('requirements/${item['id']}/close'); await load(); }
    on Problem catch (e) { if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message))); }
  }
  Future<void> share(Json item) async {
    final url = 'https://hindubusinessnetwork.in/requirements/${item['id']}';
    final link = Uri.https('wa.me', '/', {'text': '${item['title']} — $url'});
    if (!await launchUrl(link, mode: LaunchMode.externalApplication) && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not open WhatsApp.')));
    }
  }
  @override Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Business requirements'), actions: [IconButton(tooltip: 'Post requirement', icon: const Icon(CupertinoIcons.add), onPressed: create)]),
    body: SafeArea(child: Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 620), child: RefreshIndicator.adaptive(onRefresh: load, child: ListView(padding: const EdgeInsets.all(18), children: [
      Wrap(spacing: 8, children: [ChoiceChip(label: const Text('Explore'), selected: !mine, onSelected: (_) => filter(own: false)), ChoiceChip(label: const Text('My posts'), selected: mine, onSelected: (_) => filter(own: true))]),
      if (!mine) Padding(padding: const EdgeInsets.symmetric(vertical: 10), child: Wrap(spacing: 8, children: [for (final entry in {'': 'All', 'buy': 'Buy', 'sell': 'Sell', 'supplier': 'Supplier'}.entries) ChoiceChip(label: Text(entry.value), selected: kind == entry.key, onSelected: (_) => filter(type: entry.key))])),
      if (loading && items == null) const Skeleton(LoadingShape.details)
      else if (error != null) MemberStatus(error!, retry: load, icon: CupertinoIcons.wifi_slash)
      else if (items?.isEmpty == true) const MemberStatus('No requirements yet', icon: CupertinoIcons.doc_text)
      else for (final item in items ?? <Json>[]) Padding(padding: const EdgeInsets.only(bottom: 12), child: GroupSurface(padding: const EdgeInsets.all(18), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(item['title'] as String, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 4), Text('${item['kind']} · ${item['city']}, ${item['state']} · ${mine ? item['status'] : ''}', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 10), Text(item['description'] as String),
        const SizedBox(height: 10), Wrap(spacing: 8, children: [
          if (mine) OutlinedButton(onPressed: () => Navigator.push(context, CupertinoPageRoute<void>(builder: (_) => _RequirementResponses(widget.session, item))), child: const Text('Responses')),
          if (mine && item['status'] != 'closed') OutlinedButton(onPressed: () => close(item), child: const Text('Close')),
          if (!mine) FilledButton(onPressed: () => respond(item), child: const Text('Respond privately')),
          if (!mine) OutlinedButton(onPressed: () => share(item), child: const Text('Share')),
        ]),
      ]))),
      if (cursor != null) OutlinedButton(onPressed: loading ? null : () => load(more: true), child: const Text('More requirements')),
    ]))))),
  );
}

class _RequirementResponses extends StatefulWidget {
  const _RequirementResponses(this.session, this.item);
  final Session session;
  final Json item;
  @override State<_RequirementResponses> createState() => _RequirementResponsesState();
}
class _RequirementResponsesState extends State<_RequirementResponses> {
  List<Json>? rows;
  String? error;
  @override void initState() { super.initState(); load(); }
  Future<void> load() async {
    try { final page = await widget.session.get('requirements/${widget.item['id']}/responses'); if (mounted) setState(() { rows = (page['items'] as List).cast<Json>(); error = null; }); }
    on Problem catch (e) { if (mounted) setState(() => error = e.message); }
  }
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Private responses')), body: SafeArea(child: ListView(padding: const EdgeInsets.all(18), children: [
    Text(widget.item['title'] as String, style: Theme.of(context).textTheme.titleLarge), const SizedBox(height: 16),
    if (error != null) MemberStatus(error!, retry: load, icon: CupertinoIcons.wifi_slash)
    else if (rows == null) const Skeleton(LoadingShape.details)
    else if (rows!.isEmpty) const MemberStatus('No responses yet', icon: CupertinoIcons.chat_bubble_2)
    else for (final row in rows!) Padding(padding: const EdgeInsets.only(bottom: 12), child: GroupSurface(padding: const EdgeInsets.all(16), child: Text(row['message'] as String))),
  ])));
}

class _RequirementEditor extends StatefulWidget {
  const _RequirementEditor(this.session);
  final Session session;
  @override State<_RequirementEditor> createState() => _RequirementEditorState();
}
class _RequirementEditorState extends State<_RequirementEditor> {
  final formKey = GlobalKey<FormState>();
  final title = TextEditingController(), description = TextEditingController(), city = TextEditingController(), state = TextEditingController();
  String kind = 'buy'; bool busy = false; String? error;
  @override void dispose() { title.dispose(); description.dispose(); city.dispose(); state.dispose(); super.dispose(); }
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('Post a requirement')), body: SafeArea(child: Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 600), child: Form(key: formKey, child: ListView(padding: const EdgeInsets.all(20), children: [
    const Text('Staff will review this before it appears publicly. Keep private contact details out of the description.'),
    const SizedBox(height: 18), DropdownButtonFormField<String>(initialValue: kind, items: const [DropdownMenuItem(value: 'buy', child: Text('Buy requirement')), DropdownMenuItem(value: 'sell', child: Text('Sell offer')), DropdownMenuItem(value: 'supplier', child: Text('Supplier need'))], onChanged: (value) => setState(() => kind = value ?? 'buy')),
    for (final field in [(title, 'Title', 8, 120), (description, 'Details', 20, 3000), (city, 'City', 2, 80), (state, 'State', 2, 80)]) Padding(padding: const EdgeInsets.only(top: 12), child: TextFormField(controller: field.$1, decoration: InputDecoration(labelText: field.$2), minLines: field.$2 == 'Details' ? 3 : 1, maxLines: field.$2 == 'Details' ? 6 : 1, maxLength: field.$4, validator: (value) => (value?.trim().length ?? 0) < field.$3 ? 'Enter at least ${field.$3} characters' : null)),
    if (error != null) Text(error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
    const SizedBox(height: 12), FilledButton(onPressed: busy ? null : () async { if (!formKey.currentState!.validate()) return; setState(() { busy = true; error = null; }); try { await widget.session.post('requirements', {'kind': kind, 'title': title.text.trim(), 'description': description.text.trim(), 'city': city.text.trim(), 'state': state.text.trim()}); if (context.mounted) Navigator.pop(context, true); } on Problem catch (e) { if (mounted) setState(() => error = e.message); } finally { if (mounted) setState(() => busy = false); } }, child: const Text('Submit for review')),
  ]))))));
}
