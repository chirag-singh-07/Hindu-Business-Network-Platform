import 'dart:typed_data';
import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../network.dart';
import 'thread.dart';

class Feed extends StatelessWidget {
  final Timeline model;
  final int tab;
  final ScrollController scroll;
  final VoidCallback create;
  const Feed(this.model, this.tab, this.scroll, this.create, {super.key});
  @override
  Widget build(BuildContext context) {
    final rows = tab == 2
        ? model.saved.values.toList()
        : tab == 3
        ? model.posts.where((p) => p['authorId'] == model.api.me).toList()
        : model.posts;
    final saved = tab == 2;
    return RefreshIndicator(
      onRefresh: () => model.load(),
      child: ListView.builder(
        controller: scroll,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 6, 16, 30),
        itemCount: rows.length + 2,
        itemBuilder: (context, i) {
          if (i == 0) {
            return Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    saved
                        ? 'Saved posts'
                        : tab == 3
                        ? 'My posts'
                        : 'Your network',
                    style: const TextStyle(
                      fontSize: 25,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -.8,
                    ),
                  ),
                  const SizedBox(height: 10),
                  if (saved)
                    const Text('Bookmarks last for this session.')
                  else
                    InkWell(
                      onTap: create,
                      borderRadius: BorderRadius.circular(22),
                      child: Ink(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: const Color(0xfffff2e8),
                          borderRadius: BorderRadius.circular(22),
                        ),
                        child: const Row(
                          children: [
                            Icon(Icons.edit_outlined, color: saffron),
                            SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                'Share an update…',
                                style: TextStyle(fontWeight: FontWeight.w600),
                              ),
                            ),
                            Icon(Icons.image_outlined, color: saffron),
                          ],
                        ),
                      ),
                    ),
                  if (model.loading && !saved) const LinearProgressIndicator(),
                ],
              ),
            );
          }
          if (i > rows.length) {
            if (!saved && model.error != null) {
              return TextButton(
                onPressed: () => model.load(more: model.append),
                child: Text('${model.error} Retry'),
              );
            }
            return Column(
              children: [
                if (rows.isEmpty && !model.loading)
                  Padding(
                    padding: const EdgeInsets.all(22),
                    child: Text(
                      saved
                          ? 'Bookmark a post to find it here.'
                          : tab == 3
                          ? 'No posts by you in the loaded feed.'
                          : 'No posts yet. Share the first update.',
                      textAlign: TextAlign.center,
                    ),
                  ),
                if (!saved && model.cursor != null && !model.loading)
                  TextButton(
                    onPressed: () => model.load(more: true),
                    child: const Text('Load more'),
                  ),
              ],
            );
          }
          final post = rows[i - 1];
          return PostCard(model, post, key: ValueKey(post['id']));
        },
      ),
    );
  }
}

class PostCard extends StatelessWidget {
  final Timeline model;
  final Json post;
  const PostCard(this.model, this.post, {super.key});
  @override
  Widget build(BuildContext context) {
    final id = post['id'] as String;
    final name = model.api.byline(post);
    final liked = post['liked'] == true, saved = model.saved.containsKey(id);
    final date = DateTime.parse(post['createdAt']).toLocal();
    void open({bool likes = false}) => Navigator.push(
      context,
      MaterialPageRoute<void>(
        builder: (_) => Thread(model, post, likes: likes),
      ),
    );
    return Container(
      margin: const EdgeInsets.only(bottom: 18),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        border: Border.all(color: const Color(0xffece6df)),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Avatar(name),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    Text(
                      "${MaterialLocalizations.of(context).formatShortDate(date)} · ${post['visibility'] == 'public' ? 'Public' : 'Members only'}",
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: saved ? 'Remove bookmark' : 'Bookmark',
                onPressed: () => model.bookmark(post),
                icon: Icon(
                  saved ? Icons.bookmark : Icons.bookmark_outline,
                  color: saved ? saffron : null,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          SelectableText(
            post['content'],
            style: const TextStyle(fontSize: 16, height: 1.45),
          ),
          if (post['image'] != null)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: PhotoView(model, id, post['image']),
            ),
          const Divider(height: 24),
          Wrap(
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              IconButton(
                tooltip: liked ? 'Unlike' : 'Like',
                onPressed: model.pending.contains(id)
                    ? null
                    : () async {
                        try {
                          await model.like(post);
                        } catch (e) {
                          if (context.mounted) {
                            ScaffoldMessenger.of(
                              context,
                            ).showSnackBar(SnackBar(content: Text(failure(e))));
                          }
                        }
                      },
                icon: Icon(
                  liked ? Icons.favorite : Icons.favorite_outline,
                  color: liked ? saffron : null,
                ),
              ),
              TextButton(
                onPressed: () => open(likes: true),
                child: Text(
                  "${post['likes'] ?? 0} ${post['likes'] == 1 ? 'like' : 'likes'}",
                ),
              ),
              TextButton.icon(
                onPressed: () => open(),
                icon: const Icon(Icons.chat_bubble_outline, size: 19),
                label: Text(
                  "${post['comments'] ?? 0} ${post['comments'] == 1 ? 'comment' : 'comments'}",
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class PhotoView extends StatefulWidget {
  final Timeline model;
  final String id;
  final Json meta;
  const PhotoView(this.model, this.id, this.meta, {super.key});
  @override
  State<PhotoView> createState() => _PhotoViewState();
}

class _PhotoViewState extends State<PhotoView> {
  late Future<Uint8List> data = widget.model.api.image(widget.id);
  @override
  Widget build(BuildContext context) {
    Widget retry() => Center(
      child: TextButton(
        onPressed: () =>
            setState(() => data = widget.model.api.image(widget.id)),
        child: const Text('Retry photo'),
      ),
    );
    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: ColoredBox(
        color: const Color(0xfff7f5f2),
        child: AspectRatio(
          aspectRatio: (widget.meta['width'] / widget.meta['height'] as double)
              .clamp(.65, 2.2),
          child: FutureBuilder<Uint8List>(
            future: data,
            builder: (context, state) {
              if (state.hasError) return retry();
              if (!state.hasData) {
                return const Center(child: CircularProgressIndicator());
              }
              return Image.memory(
                state.data!,
                fit: BoxFit.contain,
                semanticLabel: 'Post photo',
                errorBuilder: (_, _, _) => retry(),
              );
            },
          ),
        ),
      ),
    );
  }
}
