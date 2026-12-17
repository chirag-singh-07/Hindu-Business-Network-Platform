import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'core/member_widgets.dart';
import 'core/theme/app_theme.dart';
import 'feed/feed.dart';
import 'network.dart';

enum Destination {
  profile('Profile & privacy', CupertinoIcons.person_crop_circle),
  saved('Saved', CupertinoIcons.bookmark),
  posts('My posts', CupertinoIcons.doc_text),
  chats('Chats', CupertinoIcons.chat_bubble_2),
  find('Find members', CupertinoIcons.search);

  const Destination(this.title, this.icon);
  final String title;
  final IconData icon;
}

class SettingsPage extends StatelessWidget {
  const SettingsPage({super.key});
  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    Widget group(String label, List<Destination> items) => Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            header: true,
            child: Text(
              label,
              style: theme.textTheme.titleMedium!.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          const SizedBox(height: 10),
          GroupSurface(
            child: Column(
              children: [
                for (final d in items) ...[
                  if (d != items.first) const Divider(indent: 64, height: 1),
                  CupertinoButton(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                    onPressed: () => Navigator.pop(context, d),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 17,
                          backgroundColor: colors.primaryContainer,
                          child: Icon(d.icon, size: 20, color: colors.primary),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            d.title,
                            style: theme.textTheme.bodyLarge,
                          ),
                        ),
                        Icon(
                          CupertinoIcons.chevron_right,
                          size: 17,
                          color: colors.onSurfaceVariant,
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 600),
            child: ListView(
              padding: EdgeInsets.all(
                HbnTheme.gutter(MediaQuery.sizeOf(context).width),
              ),
              children: [
                group('Account', [Destination.profile]),
                group('Your activity', [Destination.saved, Destination.posts]),
                group('Network', [Destination.chats, Destination.find]),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class LibraryPage extends StatefulWidget {
  const LibraryPage({
    super.key,
    required this.model,
    required this.saved,
    required this.create,
  });
  final Timeline model;
  final bool saved;
  final VoidCallback create;
  @override
  State<LibraryPage> createState() => _LibraryPageState();
}

class _LibraryPageState extends State<LibraryPage> {
  final scroll = ScrollController();
  @override
  void dispose() {
    scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Your activity')),
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 620),
          child: ListenableBuilder(
            listenable: widget.model,
            builder: (_, _) =>
                Feed(widget.model, widget.saved ? 2 : 3, scroll, widget.create),
          ),
        ),
      ),
    ),
  );
}
