import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/member_widgets.dart';

class DeleteRequest extends StatefulWidget {
  const DeleteRequest({super.key});
  @override
  State<DeleteRequest> createState() => _DeleteRequestState();
}

class _DeleteRequestState extends State<DeleteRequest> {
  static const choices = [
    'I no longer use HBN',
    'Privacy concerns',
    'Too many messages',
    'I have another account',
    'Something else',
    'Prefer not to say',
  ];
  final details = TextEditingController();
  String? reason;
  bool understood = false;
  String? error;
  @override
  void dispose() {
    details.dispose();
    super.dispose();
  }

  Future<void> review() async {
    final note = details.text.trim();
    final body =
        'Please review my request to delete the HBN member account registered to this email address.\n\nReason: $reason${note.isEmpty ? '' : '\nComments: $note'}\n\nPlease confirm the next steps for verifying my identity before deletion.';
    final choice = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog.adaptive(
        title: const Text('Review your request'),
        content: SingleChildScrollView(
          child: Text(
            '$body\n\nUse your registered email and choose a verified HBN support address. You still need to send the request.',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, 'copy'),
            child: const Text('Copy request'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, 'email'),
            child: const Text('Open email'),
          ),
        ],
      ),
    );
    if (choice == null || !mounted) return;
    try {
      if (choice == 'copy') {
        await Clipboard.setData(ClipboardData(text: body));
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text(
                'Copied. Send your request to HBN support for review.',
              ),
            ),
          );
        }
      } else {
        final uri = Uri(
          scheme: 'mailto',
          query:
              'subject=HBN%20account%20deletion%20request&body=${Uri.encodeComponent(body)}',
        );
        if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
          throw StateError('Email unavailable');
        }
      }
    } catch (_) {
      if (mounted) {
        setState(
          () => error = choice == 'copy'
              ? 'Couldn’t copy your request. Try again.'
              : 'Couldn’t open email. Review again and choose Copy request.',
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Delete account')),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 570),
            child: ListView(
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              padding: const EdgeInsets.all(20),
              children: [
                GroupSurface(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(
                        CupertinoIcons.exclamationmark_triangle,
                        color: theme.colorScheme.error,
                        size: 30,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        'Before you leave',
                        style: theme.textTheme.titleLarge,
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        'Only HBN staff can delete an account. This form prepares a request for you to send. Your account stays active until staff process it.',
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        'Deletion ends access and removes your profiles, connections and conversations. Your posts and comments will be redacted. Save anything you want to keep first.',
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        'For a break, sign out in Settings. To limit who can see you, edit your profile privacy.',
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
                Text(
                  'Why are you leaving?',
                  style: theme.textTheme.titleMedium,
                ),
                const SizedBox(height: 10),
                GroupSurface(
                  child: RadioGroup<String>(
                    groupValue: reason,
                    onChanged: (v) => setState(() => reason = v),
                    child: Column(
                      children: [
                        for (final option in choices)
                          RadioListTile<String>(
                            value: option,
                            title: Text(option),
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 10,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 20),
                const Text('Additional feedback (optional)'),
                const SizedBox(height: 8),
                TextField(
                  controller: details,
                  minLines: 3,
                  maxLines: 5,
                  maxLength: 400,
                  decoration: const InputDecoration(
                    hintText:
                        'Leave out passwords, codes and personal details.',
                  ),
                ),
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                  value: understood,
                  onChanged: (v) => setState(() => understood = v == true),
                  title: const Text(
                    'I understand that account deletion is permanent.',
                  ),
                ),
                if (error != null)
                  Text(
                    error!,
                    style: TextStyle(color: theme.colorScheme.error),
                  ),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: reason != null && understood ? review : null,
                  child: const Text('Review request'),
                ),
                TextButton(
                  onPressed: () => Navigator.maybePop(context),
                  child: const Text('Keep my account'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
