import 'package:flutter/material.dart';
import '../network.dart';

void openMember(BuildContext context, Member m) => showModalBottomSheet<void>(
  context: context,
  showDragHandle: true,
  useSafeArea: true,
  builder: (_) => SafeArea(
    child: Padding(
      padding: const EdgeInsets.all(22),
      child: ListTile(
        leading: Avatar(m),
        title: Text(m.business),
        subtitle: Text('${m.name} • ${m.trade} • ${m.city}'),
      ),
    ),
  ),
);

class Directory extends StatefulWidget {
  const Directory({super.key});
  @override
  State<Directory> createState() => _DirectoryState();
}

class _DirectoryState extends State<Directory> {
  String query = '';
  @override
  Widget build(BuildContext context) {
    final result = members.where(
      (m) => [
        m.name,
        m.business,
        m.city,
        m.trade,
      ].any((v) => v.toLowerCase().contains(query)),
    );
    return ListView(
      primary: false,
      padding: const EdgeInsets.all(16),
      children: [
        Text('Find members', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 12),
        TextField(
          decoration: const InputDecoration(
            prefixIcon: Icon(Icons.search),
            hintText: 'Name, business or city',
          ),
          onChanged: (v) => setState(() => query = v.trim().toLowerCase()),
        ),
        const SizedBox(height: 16),
        if (result.isEmpty) const Text('No matches. Try a city or trade.'),
        for (final m in result)
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: Avatar(m),
            title: Text(m.business),
            subtitle: Text('${m.name} • ${m.city}'),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => openMember(context, m),
          ),
      ],
    );
  }
}
