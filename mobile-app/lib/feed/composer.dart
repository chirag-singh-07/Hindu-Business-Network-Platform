import 'package:flutter/material.dart';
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
    return PopScope(
      canPop: !sending,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('New post'),
          actions: [
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: FilledButton(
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
          child: ListView(
            padding: const EdgeInsets.all(18),
            children: [
              SegmentedButton<String>(
                segments: const [
                  ButtonSegment(value: 'members', label: Text('Members only')),
                  ButtonSegment(value: 'public', label: Text('Public')),
                ],
                selected: {visibility},
                onSelectionChanged: busy
                    ? null
                    : (s) => setState(() => visibility = s.single),
              ),
              if (visibility == 'public')
                const Text('Anyone with the link can see this post.'),
              const SizedBox(height: 18),
              TextField(
                controller: caption,
                enabled: !busy,
                minLines: 4,
                maxLines: 10,
                maxLength: 3000,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  hintText: 'Share a business update or ask a question…',
                ),
              ),
              if (photo != null)
                ClipRRect(
                  borderRadius: BorderRadius.circular(18),
                  child: Image.memory(
                    photo!.bytes,
                    cacheWidth: 900,
                    height: 240,
                    fit: BoxFit.contain,
                    errorBuilder: (_, _, _) =>
                        const Text('Preview unavailable'),
                  ),
                ),
              Wrap(
                children: [
                  TextButton.icon(
                    onPressed: busy ? null : choose,
                    icon: const Icon(Icons.add_photo_alternate_outlined),
                    label: Text(photo == null ? 'Add photo' : 'Change photo'),
                  ),
                  if (photo != null)
                    TextButton(
                      onPressed: busy
                          ? null
                          : () => setState(() => photo = null),
                      child: const Text('Remove'),
                    ),
                ],
              ),
              const Text(
                'Add a caption with your photo. JPEG, PNG or WebP up to 5 MB and 25 megapixels.',
              ),
              if (busy) const LinearProgressIndicator(),
              if (error != null)
                Text(
                  error!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
