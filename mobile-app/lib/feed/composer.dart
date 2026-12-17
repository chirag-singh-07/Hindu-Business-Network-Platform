import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';
import '../auth/auth_layout.dart';
import 'package:image_picker/image_picker.dart';
import '../network.dart';
import '../auth/session.dart';
import 'social.dart';

class Composer extends StatefulWidget {
  final Social api;
  const Composer(this.api, {super.key});
  @override
  State<Composer> createState() => _ComposerState();
}

class _ComposerState extends State<Composer> {
  final caption = TextEditingController();
  Photo? photo;
  String visibility = 'members';
  bool sending = false, picking = false;
  String? error;
  @override
  void dispose() {
    caption.dispose();
    super.dispose();
  }

  Future<void> choose() async {
    setState(() {
      picking = true;
      error = null;
    });
    try {
      final file = await ImagePicker().pickImage(
        source: ImageSource.gallery,
        requestFullMetadata: false,
      );
      if (file != null) photo = await Photo.read(file);
    } catch (e) {
      error = e is Problem
          ? e.message
          : 'Could not open the photo. Check photo access and retry.';
    } finally {
      if (mounted) setState(() => picking = false);
    }
  }

  Future<void> publish() async {
    final text = caption.text.trim();
    if (text.isEmpty || text.length > 3000 || sending || picking) return;
    setState(() {
      sending = true;
      error = null;
    });
    try {
      final post = await widget.api.publish(text, visibility, photo);
      if (mounted) Navigator.pop(context, post);
    } catch (e) {
      if (mounted) {
        setState(() {
          sending = false;
          error = failure(e);
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final busy = sending || picking;
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final gutter = HbnTheme.gutter(MediaQuery.sizeOf(context).width);
    return PopScope(
      canPop: !sending,
      child: Scaffold(
        appBar: AppBar(
          leading: IconButton(
            tooltip: 'Close',
            icon: const Icon(CupertinoIcons.xmark),
            onPressed: sending ? null : () => Navigator.maybePop(context),
          ),
          title: const Text('New post'),
          actions: [
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: FilledButton(
                style: FilledButton.styleFrom(
                  minimumSize: const Size(70, 36),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 6,
                  ),
                  tapTargetSize: MaterialTapTargetSize.padded,
                ),
                onPressed:
                    busy ||
                        caption.text.trim().isEmpty ||
                        caption.text.trim().length > 3000
                    ? null
                    : publish,
                child: const Text('Post'),
              ),
            ),
          ],
        ),
        body: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 620),
              child: ListView(
                keyboardDismissBehavior:
                    ScrollViewKeyboardDismissBehavior.onDrag,
                padding: EdgeInsets.fromLTRB(gutter, 12, gutter, 24),
                children: [
                  Text(
                    'Who can see this?',
                    style: theme.textTheme.titleMedium!.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 10),
                  IgnorePointer(
                    ignoring: busy,
                    child: CupertinoSlidingSegmentedControl<String>(
                      backgroundColor: colors.outline.withValues(alpha: .16),
                      thumbColor: colors.surface,
                      groupValue: visibility,
                      children: {
                        for (final (id, title) in const [
                          ('members', 'Members only'),
                          ('public', 'Public'),
                        ])
                          id: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 4,
                              vertical: 10,
                            ),
                            child: Text(
                              title,
                              textAlign: TextAlign.center,
                              style: theme.textTheme.labelLarge!.copyWith(
                                color: visibility == id
                                    ? colors.primary
                                    : colors.onSurfaceVariant,
                              ),
                            ),
                          ),
                      },
                      onValueChanged: (value) {
                        if (value != null && !busy) {
                          setState(() => visibility = value);
                        }
                      },
                    ),
                  ),
                  if (visibility == 'public') ...[
                    const SizedBox(height: 10),
                    const AuthMessage(
                      'Anyone with the link can see this post.',
                    ),
                  ],
                  const SizedBox(height: 20),
                  GroupSurface(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        TextField(
                          controller: caption,
                          enabled: !busy,
                          minLines: 5,
                          maxLines: 10,
                          maxLength: 3000,
                          onChanged: (_) => setState(() {}),
                          style: theme.textTheme.bodyLarge!.copyWith(
                            color: colors.onSurface,
                            fontSize: 17,
                          ),
                          decoration: InputDecoration(
                            filled: false,
                            contentPadding: EdgeInsets.zero,
                            isDense: true,
                            enabledBorder: InputBorder.none,
                            focusedBorder: InputBorder.none,
                            disabledBorder: InputBorder.none,
                            hintText:
                                'Share a business update or ask a question…',
                            hintStyle: theme.textTheme.bodyLarge,
                          ),
                        ),
                        if (photo != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 12, bottom: 8),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(16),
                              child: Image.memory(
                                photo!.bytes,
                                cacheWidth: 900,
                                height: 240,
                                fit: BoxFit.contain,
                                errorBuilder: (_, _, _) =>
                                    const Text('Preview unavailable'),
                              ),
                            ),
                          ),
                        const SizedBox(height: 12),
                        const Divider(height: 1),
                        Wrap(
                          spacing: 12,
                          children: [
                            TextButton.icon(
                              onPressed: busy ? null : choose,
                              icon: const Icon(CupertinoIcons.photo, size: 21),
                              label: Text(
                                photo == null ? 'Add photo' : 'Change photo',
                              ),
                            ),
                            if (photo != null)
                              TextButton(
                                style: TextButton.styleFrom(
                                  foregroundColor: colors.error,
                                ),
                                onPressed: busy
                                    ? null
                                    : () => setState(() => photo = null),
                                child: const Text('Remove'),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'Add a caption with your photo. JPEG, PNG or WebP up to 5 MB and 25 megapixels.',
                    style: theme.textTheme.bodyMedium!.copyWith(
                      color: colors.onSurfaceVariant,
                      height: 1.4,
                    ),
                  ),
                  if (busy) const MemberLoading(),
                  if (error != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 16),
                      child: AuthMessage(error!, isError: true),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
