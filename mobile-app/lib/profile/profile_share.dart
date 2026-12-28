import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:url_launcher/url_launcher.dart';

Future<void> showBusinessShare(
  BuildContext context, {
  required String businessId,
  required String businessName,
}) async {
  final url = Uri.https('hindubusinessnetwork.in', '/businesses/$businessId');
  await showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    builder: (sheetContext) => SafeArea(
      child: Center(
        heightFactor: 1,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 460),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Share business profile',
                  style: Theme.of(sheetContext).textTheme.titleLarge,
                ),
                const SizedBox(height: 6),
                Text(
                  businessName,
                  style: Theme.of(sheetContext).textTheme.bodyLarge,
                ),
                const SizedBox(height: 16),
                Center(
                  child: Semantics(
                    label: 'QR code for $url',
                    child: QrImageView(
                      data: url.toString(),
                      version: QrVersions.auto,
                      size: 208,
                      backgroundColor: Colors.white,
                      padding: const EdgeInsets.all(12),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                SelectableText(url.toString(), textAlign: TextAlign.center),
                const SizedBox(height: 18),
                FilledButton.icon(
                  onPressed: () async {
                    await Clipboard.setData(
                      ClipboardData(text: url.toString()),
                    );
                    if (sheetContext.mounted) {
                      ScaffoldMessenger.of(sheetContext).showSnackBar(
                        const SnackBar(content: Text('Business link copied')),
                      );
                    }
                  },
                  icon: const Icon(CupertinoIcons.doc_on_doc),
                  label: const Text('Copy link'),
                ),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  onPressed: () async {
                    final share = Uri.https('wa.me', '/', {
                      'text': '$businessName — $url',
                    });
                    if (!await launchUrl(
                          share,
                          mode: LaunchMode.externalApplication,
                        ) &&
                        sheetContext.mounted) {
                      ScaffoldMessenger.of(sheetContext).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'Could not open WhatsApp. Copy the link instead.',
                          ),
                        ),
                      );
                    }
                  },
                  icon: const Icon(CupertinoIcons.chat_bubble),
                  label: const Text('Share on WhatsApp'),
                ),
                const SizedBox(height: 12),
                Text(
                  'Only businesses set to Public have a shareable page.',
                  style: Theme.of(sheetContext).textTheme.bodySmall,
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
