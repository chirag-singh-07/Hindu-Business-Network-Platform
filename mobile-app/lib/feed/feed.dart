import 'package:flutter/material.dart';
import '../network.dart';
import '../directory/directory.dart';

Future<String?> compose(BuildContext context, String title, String action) =>
    showModalBottomSheet<String>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) {
        String value = '';
        return StatefulBuilder(
          builder: (_, update) => SingleChildScrollView(
            padding: EdgeInsets.fromLTRB(
              20,
              0,
              20,
              24 + MediaQuery.viewInsetsOf(ctx).bottom,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(title, style: Theme.of(ctx).textTheme.titleLarge),
                const SizedBox(height: 16),
                TextField(
                  autofocus: true,
                  minLines: 2,
                  maxLines: 5,
                  maxLength: 1000,
                  decoration: InputDecoration(
                    hintText: action == 'Post'
                        ? 'Share a business update'
                        : 'Write a comment',
                  ),
                  onChanged: (v) => update(() => value = v.trim()),
                ),
                FilledButton(
                  onPressed: value.isEmpty
                      ? null
                      : () => Navigator.pop(ctx, value),
                  child: Text(action),
                ),
              ],
            ),
          ),
        );
      },
    );

class Feed extends StatelessWidget {
  final Network model;
  final bool saved;
  final Member? member;
  const Feed(this.model, {super.key, this.saved = false, this.member});
  @override
  Widget build(BuildContext context) {
    final items = model.posts.where(
      (p) => (!saved || p.saved) && (member == null || p.author == member),
    );
    return ListView(
      primary: false,
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
      children: [
        if (saved)
          Text('Saved posts', style: Theme.of(context).textTheme.headlineSmall)
        else if (member != null)
          ListTile(
            leading: Avatar(me),
            title: const Text('Your profile'),
            subtitle: const Text('Local preview • Your posts'),
          )
        else
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                for (final m in members)
                  InkWell(
                    onTap: () => openMember(context, m),
                    borderRadius: BorderRadius.circular(20),
                    child: Padding(
                      padding: const EdgeInsets.only(right: 16),
                      child: Column(
                        children: [
                          DecoratedBox(
                            decoration: const BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: LinearGradient(
                                colors: [Color(0xffffc34a), saffron],
                              ),
                            ),
                            child: Padding(
                              padding: const EdgeInsets.all(2),
                              child: Avatar(m),
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(m.name),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        if (items.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 36),
            child: Text(
              saved
                  ? 'Bookmark a post to find it here.'
                  : 'Tap + to write your first post.',
              textAlign: TextAlign.center,
            ),
          ),
        for (final post in items) PostCard(model, post),
      ],
    );
  }
}

class PostCard extends StatelessWidget {
  final Network model;
  final Post p;
  const PostCard(this.model, this.p, {super.key});
  @override
  Widget build(BuildContext context) {
    final m = p.author;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: m.color,
              borderRadius: BorderRadius.circular(26),
            ),
            child: Stack(
              children: [
                if (p.title != null)
                  Positioned(
                    right: -64,
                    bottom: -62,
                    child: Icon(
                      members[0] == m
                          ? Icons.local_florist
                          : members[1] == m
                          ? Icons.coffee
                          : Icons.blur_on,
                      size: 290,
                      color: Colors.white24,
                    ),
                  ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ListTile(
                      leading: Avatar(m),
                      textColor: Colors.white,
                      title: Text(
                        m.business,
                        style: const TextStyle(fontWeight: FontWeight.bold),
                      ),
                      subtitle: Text('${m.name} • ${m.city}'),
                      onTap: () => openMember(context, m),
                    ),
                    if (p.title != null)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(18, 86, 16, 20),
                        child: Text(
                          p.title!,
                          style: const TextStyle(
                            color: Color(0xffffe5b3),
                            fontFamily: 'serif',
                            fontSize: 43,
                            fontWeight: FontWeight.bold,
                            letterSpacing: -1.5,
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
          Row(
            children: [
              IconButton(
                tooltip: p.liked ? 'Unlike' : 'Like',
                onPressed: () => model.like(p),
                icon: Icon(
                  p.liked ? Icons.favorite : Icons.favorite_border,
                  color: p.liked ? saffron : null,
                ),
              ),
              IconButton(
                tooltip: 'Add comment',
                onPressed: () async {
                  final v = await compose(context, 'Add comment', 'Reply');
                  if (v != null && context.mounted) model.reply(p, v);
                },
                icon: const Icon(Icons.chat_bubble_outline_rounded),
              ),
              if (p.comments.isNotEmpty) Text(p.comments.length.toString()),
              const Spacer(),
              IconButton(
                tooltip: p.saved ? 'Remove bookmark' : 'Bookmark',
                onPressed: () => model.save(p),
                icon: Icon(
                  p.saved ? Icons.bookmark : Icons.bookmark_border,
                  color: p.saved ? saffron : null,
                ),
              ),
            ],
          ),
          Text(p.body, style: const TextStyle(fontSize: 16, height: 1.4)),
          for (final reply in p.comments)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(
                'You   $reply',
                style: const TextStyle(color: Colors.black87),
              ),
            ),
        ],
      ),
    );
  }
}
