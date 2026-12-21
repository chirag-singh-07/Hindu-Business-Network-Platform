import 'dart:convert';

import 'package:flutter/cupertino.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:image/image.dart' as img;
import 'package:image_picker/image_picker.dart';
import '../auth/session.dart';
import '../feed/social.dart';

Uint8List thumbnail(Uint8List bytes) {
  final original = img.decodeImage(bytes);
  if (original == null) throw const Problem('Choose a different photo.');
  final square = img.copyResizeCropSquare(
    img.bakeOrientation(original),
    size: 256,
  );
  // Keep only pixels, never EXIF or location metadata.
  final pixels = img.Image.fromBytes(
    width: 256,
    height: 256,
    bytes: square.getBytes(order: img.ChannelOrder.rgb).buffer,
    numChannels: 3,
  );
  return img.encodeJpg(pixels, quality: 84);
}

class ProfilePhoto extends ValueNotifier<Uint8List?> {
  ProfilePhoto(this.vault, String id)
    : key = id.isEmpty ? null : 'avatar_$id',
      super(null);
  final Vault vault;
  final String? key;
  int _revision = 0;
  bool _disposed = false;
  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }

  Future<void> restore() async {
    final revision = _revision;
    if (key == null) return;
    try {
      final data = await vault.read(key!);
      if (!_disposed && revision == _revision && data != null) {
        value = base64Decode(data);
      }
    } catch (_) {
      /* Rendering falls back to the person icon. */
    }
  }

  Future<void> change(BuildContext context) async {
    final choice = await showCupertinoModalPopup<String>(
      context: context,
      builder: (ctx) => CupertinoActionSheet(
        title: const Text('Profile photo'),
        message: const Text('Only you see this photo on this device.'),
        actions: [
          CupertinoActionSheetAction(
            onPressed: () => Navigator.pop(ctx, 'pick'),
            child: const Text('Choose photo'),
          ),
          if (value != null)
            CupertinoActionSheetAction(
              isDestructiveAction: true,
              onPressed: () => Navigator.pop(ctx, 'remove'),
              child: const Text('Remove photo'),
            ),
        ],
        cancelButton: CupertinoActionSheetAction(
          onPressed: () => Navigator.pop(ctx),
          child: const Text('Cancel'),
        ),
      ),
    );
    if (choice == null || key == null || _disposed) return;
    try {
      Uint8List? next;
      if (choice == 'pick') {
        final file = await ImagePicker().pickImage(
          source: ImageSource.gallery,
          maxWidth: 960,
          maxHeight: 960,
          requestFullMetadata: false,
        );
        if (file == null) return;
        final photo = await Photo.read(file);
        next = await compute(thumbnail, photo.bytes);
      }
      if (_disposed) return;
      _revision++;
      await vault.save(key!, next == null ? null : base64Encode(next));
      if (!_disposed) value = next;
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              e is Problem
                  ? e.message
                  : 'Couldn’t update the photo. Try again.',
            ),
          ),
        );
      }
    }
  }
}

class FramedPhoto extends StatelessWidget {
  const FramedPhoto(
    this.photo, {
    required this.size,
    this.active = true,
    this.remote,
    super.key,
  });
  final ProfilePhoto? photo;
  final double size;
  final bool active;
  final Uint8List? remote;
  @override
  Widget build(BuildContext context) {
    final c = Theme.of(context).colorScheme;
    final small = size < 40;
    final decodeWidth = (size * MediaQuery.devicePixelRatioOf(context))
        .round()
        .clamp(48, 512);
    Widget fallback() => ColoredBox(
      color: c.primaryContainer,
      child: Center(
        child: Icon(
          CupertinoIcons.person_fill,
          color: active ? c.primary : c.onSurfaceVariant,
          size: size * .53,
        ),
      ),
    );
    return ExcludeSemantics(
      child: Container(
        width: size,
        height: size,
        padding: EdgeInsets.all(small ? 1.4 : 3),
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(
            color: c.primary.withValues(alpha: active ? 1 : .65),
            width: small ? 1.5 : 2.4,
          ),
        ),
        child: ClipOval(
          child: photo == null
              ? remote == null
                    ? fallback()
                    : Image.memory(
                        remote!,
                        fit: BoxFit.cover,
                        cacheWidth: decodeWidth,
                        errorBuilder: (_, _, _) => fallback(),
                      )
              : ValueListenableBuilder(
                  valueListenable: photo!,
                  builder: (_, bytes, _) => bytes == null && remote == null
                      ? fallback()
                      : Image.memory(
                          bytes ?? remote!,
                          fit: BoxFit.cover,
                          cacheWidth: decodeWidth,
                          errorBuilder: (_, _, _) => fallback(),
                        ),
                ),
        ),
      ),
    );
  }
}

class MemberPicture extends StatelessWidget {
  const MemberPicture({
    required this.api,
    required this.userId,
    required this.size,
    this.photo,
    this.active = true,
    super.key,
  });

  final Social api;
  final String userId;
  final double size;
  final ProfilePhoto? photo;
  final bool active;

  @override
  Widget build(BuildContext context) => FutureBuilder<Uint8List?>(
    future: api.businessLogo(userId),
    builder: (_, snapshot) =>
        FramedPhoto(photo, size: size, active: active, remote: snapshot.data),
  );
}
