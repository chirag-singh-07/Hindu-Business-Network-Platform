import 'dart:typed_data';
import 'package:flutter/cupertino.dart';
import '../core/theme/app_theme.dart';
import '../core/member_widgets.dart';

import 'package:flutter/material.dart';
import '../auth/session.dart';
import '../network.dart';
import '../profile/profile_photo.dart';
import 'thread.dart';

class Feed extends StatelessWidget {
  final Timeline model;
  final ProfilePhoto? photo;
  final int tab;
  final ScrollController scroll;
  final VoidCallback create;
  const Feed(
    this.model,
    this.tab,
    this.scroll,
    this.create, {
    super.key,
    this.photo,
  });
  @override
  Widget build(BuildContext context) {
    final rows = tab == 2
        ? model.saved.values.toList()
        : tab == 3
        ? model.posts.where((p) => p['authorId'] == model.api.me).toList()
        : model.posts;
    final saved = tab == 2;
    final gutter = HbnTheme.gutter(MediaQuery.sizeOf(context).width);
    return RefreshIndicator.adaptive(
      onRefresh: () => model.load(),
      child: ListView.builder(
        controller: scroll,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(gutter, 8, gutter, 20),
        itemCount: rows.length + 2,
        itemBuilder: (context, i) {
          if (i == 0) {
            final theme = Theme.of(context);
            return Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Semantics(
                    header: true,
                    child: Text(
                      saved
                          ? 'Saved posts'
                          : tab == 3
                          ? 'My posts'
                          : 'Your network',
                      style: theme.textTheme.headlineLarge,
                    ),
                  ),
                  const SizedBox(height: 16),
                  if (saved)
                    Text(
                      'Bookmarks last for this session.',
                      style: theme.textTheme.bodyLarge,
                    )
                  else
                    GroupSurface(
                      child: TextButton(
                        style: TextButton.styleFrom(
                          alignment: Alignment.centerLeft,
                          padding: const EdgeInsets.fromLTRB(12, 12, 18, 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(22),
                          ),
                        ),
                        onPressed: create,
                        child: Row(
                          children: [
                            MemberPicture(
                              api: model.api,
                              userId: model.api.me,
                              size: 36,
                              photo: photo,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Text(
                                'Share an update…',
                                style: theme.textTheme.bodyLarge,
                              ),
                            ),
                            const SizedBox(width: 6),
                            const Icon(CupertinoIcons.photo, size: 22),
                          ],
                        ),
                      ),
                    ),
                  if (model.loading &&
                      !saved &&
                      !model.append &&
                      rows.isEmpty) ...[
                    const SizedBox(height: 16),
                    const Skeleton(LoadingShape.post),
                  ],
                ],
              ),
            );
          }
          if (i > rows.length) {
            if (!saved && model.error != null) {
              return MemberStatus(
                'Couldn’t load posts',
                icon: CupertinoIcons.exclamationmark_circle,
                detail: model.error,
                retry: () => model.load(more: model.append),
              );
            }
            if (model.loading && model.append && !saved) {
              return const Skeleton(LoadingShape.post);
            }
            return Column(
              children: [
                if (rows.isEmpty && (saved || !model.loading))
                  MemberStatus(
                    saved
                        ? 'No saved posts'
                        : tab == 3
                        ? 'No posts by you'
                        : 'No posts yet',
                    icon: saved
                        ? CupertinoIcons.bookmark
                        : CupertinoIcons.text_bubble,
                    detail: saved
                        ? 'Bookmark a post to find it here.'
                        : tab == 3
                        ? 'Your posts from the loaded feed will appear here.'
                        : 'Share the first update with your network.',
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
          return PostCard(model, post, photo: photo, key: ValueKey(post['id']));
        },
      ),
    );
  }
}

class PostCard extends StatelessWidget {
  final Timeline model;
  final Json post;
  final ProfilePhoto? photo;
  const PostCard(this.model, this.post, {super.key, this.photo});
  @override
  Widget build(BuildContext context) {
    final id = post['id'] as String;
    final name = model.api.byline(post);
    final liked = post['liked'] == true, saved = model.saved.containsKey(id);
    final date = DateTime.parse(post['createdAt']).toLocal();
    void open({bool likes = false}) => Navigator.push(
      context,
      CupertinoPageRoute<void>(
        builder: (_) => Thread(model, post, likes: likes),
      ),
    );
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: GroupSurface(
        padding: const EdgeInsets.fromLTRB(16, 14, 12, 4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                if (post['staffAuthored'] == true ||
                    post['authorId'] is! String)
                  Avatar(name),
                if (post['staffAuthored'] != true && post['authorId'] is String)
                  MemberPicture(
                    api: model.api,
                    userId: post['authorId'] as String,
                    size: 42,
                    photo: post['authorId'] == model.api.me ? photo : null,
                  ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        name,
                        style: theme.textTheme.titleMedium!.copyWith(
                          fontWeight: FontWeight.w700,
                          letterSpacing: -.3,
                        ),
                      ),
                      Text(
                        "${MaterialLocalizations.of(context).formatShortDate(date)} · ${post['visibility'] == 'public' ? 'Public' : 'Members only'}",
                        style: theme.textTheme.bodySmall!.copyWith(
                          color: colors.onSurfaceVariant,
                          height: 1.45,
                          fontSize: 13,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  tooltip: saved ? 'Remove bookmark' : 'Bookmark',
                  onPressed: () => model.bookmark(post),
                  icon: ToggleGlyph(
                    selected: saved,
                    icon: CupertinoIcons.bookmark,
                    filled: CupertinoIcons.bookmark_fill,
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
            const SizedBox(height: 14),
            const Divider(height: 1),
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
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text(failure(e))),
                              );
                            }
                          }
                        },
                  icon: ToggleGlyph(
                    selected: liked,
                    icon: CupertinoIcons.heart,
                    filled: CupertinoIcons.heart_fill,
                  ),
                ),
                TextButton(
                  style: TextButton.styleFrom(
                    foregroundColor: liked
                        ? colors.primary
                        : colors.onSurfaceVariant,
                    textStyle: theme.textTheme.labelLarge,
                  ),
                  onPressed: () => open(likes: true),
                  child: Text(
                    "${post['likes'] ?? 0} ${post['likes'] == 1 ? 'like' : 'likes'}",
                  ),
                ),
                TextButton.icon(
                  style: TextButton.styleFrom(
                    foregroundColor: colors.onSurfaceVariant,
                    textStyle: theme.textTheme.labelLarge,
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                  ),
                  onPressed: () => open(),
                  icon: const Icon(CupertinoIcons.bubble_left, size: 19),
                  label: Text(
                    "${post['comments'] ?? 0} ${post['comments'] == 1 ? 'comment' : 'comments'}",
                  ),
                ),
              ],
            ),
          ],
        ),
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
        color: Theme.of(context).scaffoldBackgroundColor,
        child: AspectRatio(
          aspectRatio: (widget.meta['width'] / widget.meta['height'] as double)
              .clamp(.65, 2.2),
          child: FutureBuilder<Uint8List>(
            future: data,
            builder: (context, state) {
              if (state.hasError) return retry();
              if (!state.hasData) {
                return const Skeleton(LoadingShape.photo);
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
