import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../auth/auth_layout.dart';
import '../auth/session.dart';
import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';
import '../feed/social.dart' show Photo;
import '../network.dart';
import 'profile_api.dart';

const businessTypes = {
  'product_based': 'Product based',
  'service_based': 'Service based',
  'sole_proprietorship': 'Sole proprietorship',
  'partnership': 'Partnership',
  'limited_liability_partnership': 'Limited liability partnership',
  'private_limited': 'Private limited',
  'public_limited': 'Public limited',
  'other': 'Other',
};

class ProfileEditor extends StatefulWidget {
  const ProfileEditor({
    super.key,
    required this.api,
    required this.kind,
    required this.initial,
  });
  final ProfileApi api;
  final ProfileKind kind;
  final Json? initial;
  @override
  State<ProfileEditor> createState() => _ProfileEditorState();
}

class _ProfileEditorState extends State<ProfileEditor> {
  final form = GlobalKey<FormState>();
  final scroll = ScrollController();
  final values = <String, TextEditingController>{};
  final anchors = <String, GlobalKey<FormFieldState<String>>>{};
  bool get business => widget.kind == ProfileKind.business;
  bool get creating => widget.initial == null;
  String get sharingKey =>
      business ? 'contactVisibility' : 'locationVisibility';
  late bool listed = creating || widget.initial?['visibility'] == 'members';
  late bool shared = widget.initial?[sharingKey] == 'members';
  late String businessAudience =
      widget.initial?['visibility'] as String? ?? 'members';
  late String contactAudience =
      widget.initial?['contactVisibility'] as String? ?? 'private';
  late String? type = widget.initial?['businessType'];
  Photo? logo;
  bool picking = false, saving = false;
  bool get busy => picking || saving;
  String? error;

  @override
  void dispose() {
    scroll.dispose();
    for (final c in values.values) {
      c.dispose();
    }
    super.dispose();
  }

  String original(String key) {
    final value = widget.initial?[key];
    if (value is List) return value.join('\n');
    return value as String? ?? '';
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
      if (file != null) logo = await Photo.read(file);
    } catch (e) {
      error = e is Problem
          ? e.message
          : 'Unable to open your logo. Check photo permissions.';
    } finally {
      if (mounted) setState(() => picking = false);
    }
  }

  String normalized(String key, String value) {
    final text = value.trim();
    return switch (key) {
      'countryCode' || 'gstin' => text.toUpperCase(),
      'contactPhone' => text.replaceAll(RegExp(r'[ ()-]'), ''),
      _ => text,
    };
  }

  List<String> services(String text) =>
      text.split('\n').map((s) => s.trim()).where((s) => s.isNotEmpty).toList();

  Future<void> save() async {
    if (busy) return;
    FocusScope.of(context).unfocus();
    final valid = form.currentState!.validate();
    final missingLogo = business && creating && logo == null;
    setState(
      () => error = missingLogo ? 'Choose a business logo to continue.' : null,
    );
    if (!valid || missingLogo) {
      final invalid = anchors.values.where(
        (k) => k.currentState?.hasError == true,
      );
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        final target = invalid.isEmpty ? null : invalid.first.currentContext;
        if (missingLogo || target == null) {
          scroll.jumpTo(0);
        } else {
          Scrollable.ensureVisible(target, alignment: .25);
        }
      });
      return;
    }
    final patch = <String, dynamic>{};
    for (final entry in values.entries) {
      final key = entry.key;
      final text = normalized(key, entry.value.text);
      if (text == normalized(key, original(key))) continue;
      patch[key] = key == 'productsAndServices'
          ? services(text)
          : text.isEmpty && (key == 'website' || key == 'gstin')
          ? null
          : text;
    }
    if (business && type != widget.initial?['businessType']) {
      patch['businessType'] = type;
    }
    final audiences = business
        ? {'visibility': businessAudience, 'contactVisibility': contactAudience}
        : {
            'visibility': listed ? 'members' : 'private',
            sharingKey: shared ? 'members' : 'private',
          };
    for (final item in audiences.entries) {
      if (item.value != widget.initial?[item.key]) patch[item.key] = item.value;
    }
    if (patch.isEmpty) {
      Navigator.pop(context);
      return;
    }
    setState(() => saving = true);
    try {
      final result = await widget.api.save(
        widget.kind,
        patch,
        create: creating,
        logo: logo,
      );
      if (!mounted) return;
      // The PATCH response can omit private address fields.
      Navigator.pop(context, <String, dynamic>{
        ...?widget.initial,
        ...patch,
        ...result,
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        saving = false;
        error = failure(e);
      });
      scroll.jumpTo(0);
    }
  }

  GlobalKey<FormFieldState<String>> anchor(String key) =>
      anchors.putIfAbsent(key, () => GlobalKey<FormFieldState<String>>());

  Widget field(
    String key,
    String label,
    String hint,
    int limit, {
    bool requiredField = false,
    int lines = 1,
    TextInputType? keyboard,
  }) {
    final controller = values.putIfAbsent(
      key,
      () => TextEditingController(text: original(key)),
    );
    final multi = lines > 1;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          requiredField ? label : '$label (optional)',
          style: Theme.of(context).textTheme.labelLarge,
        ),
        const SizedBox(height: 7),
        Semantics(
          label: label,
          child: TextFormField(
            key: anchor(key),
            controller: controller,
            enabled: !busy,
            textCapitalization: key == 'countryCode' || key == 'gstin'
                ? TextCapitalization.characters
                : keyboard != null
                ? TextCapitalization.none
                : multi
                ? TextCapitalization.sentences
                : TextCapitalization.words,
            keyboardType:
                keyboard ??
                (multi ? TextInputType.multiline : TextInputType.text),
            textInputAction: multi
                ? TextInputAction.newline
                : TextInputAction.next,
            autocorrect: keyboard == null,
            minLines: lines,
            maxLines: multi ? 8 : 1,
            decoration: InputDecoration(hintText: hint, errorMaxLines: 4),
            validator: (raw) {
              final v = normalized(key, raw ?? '');
              if (v.isEmpty) {
                return requiredField
                    ? 'Enter your ${label.toLowerCase()}.'
                    : null;
              }
              if (v.runes.length > limit) {
                return 'Use at most $limit characters.';
              }
              switch (key) {
                case 'countryCode':
                  if (!RegExp(r'^[A-Z]{2}$').hasMatch(v)) {
                    return 'Use two letters, such as IN.';
                  }
                case 'contactPhone':
                  if (!RegExp(r'^\+?[1-9]\d{7,14}$').hasMatch(v)) {
                    return 'Include the calling code and 8–15 digits.';
                  }
                case 'contactEmail':
                  if (!RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(v)) {
                    return 'Enter a valid contact email.';
                  }
                case 'website':
                  final uri = Uri.tryParse(v);
                  if (uri == null ||
                      !['https', 'http'].contains(uri.scheme) ||
                      !uri.host.contains('.') ||
                      uri.userInfo.isNotEmpty) {
                    return 'Include https:// and a valid domain.';
                  }
                case 'gstin':
                  if (!RegExp(r'^\d{2}[A-Z0-9]{13}$').hasMatch(v)) {
                    return 'Use 15 characters starting with two digits.';
                  }
                case 'productsAndServices':
                  final items = services(v);
                  if (items.length > 25 ||
                      items.any((s) => s.runes.length > 80)) {
                    return 'Use up to 25 lines of 80 characters each.';
                  }
                  if (items.toSet().length != items.length) {
                    return 'Remove duplicate entries.';
                  }
              }
              return null;
            },
          ),
        ),
      ],
    );
  }

  Widget group(String title, List<Widget> children) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            title,
            style: theme.textTheme.titleLarge!.copyWith(
              fontWeight: FontWeight.w700,
              letterSpacing: -.5,
            ),
          ),
          const SizedBox(height: 14),
          for (final (i, item) in children.indexed) ...[
            if (i > 0) const SizedBox(height: 16),
            item,
          ],
        ],
      ),
    );
  }

  Widget toggle(String label, bool value, ValueChanged<bool> set) => Row(
    children: [
      Expanded(
        child: Text(label, style: Theme.of(context).textTheme.titleSmall),
      ),
      const SizedBox(width: 10),
      Semantics(
        label: label,
        child: CupertinoSwitch(
          value: value,
          activeTrackColor: Theme.of(context).colorScheme.primary,
          onChanged: busy ? null : set,
        ),
      ),
    ],
  );

  Widget audience(String label, String value, ValueChanged<String> change) =>
      DropdownButtonFormField<String>(
        initialValue: value,
        isExpanded: true,
        decoration: InputDecoration(labelText: label),
        items: const [
          DropdownMenuItem(value: 'private', child: Text('Only me')),
          DropdownMenuItem(value: 'members', child: Text('HBN members')),
          DropdownMenuItem(value: 'public', child: Text('Everyone (public)')),
        ],
        onChanged: busy
            ? null
            : (v) {
                if (v != null) change(v);
              },
      );

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final gutter = HbnTheme.gutter(MediaQuery.sizeOf(context).width);
    final title = business
        ? (creating ? 'Add business' : 'Edit business')
        : (creating ? 'Create profile' : 'Edit profile');
    return PopScope(
      canPop: !saving,
      child: Scaffold(
        appBar: AppBar(
          leading: IconButton(
            tooltip: 'Cancel',
            icon: const Icon(CupertinoIcons.xmark),
            onPressed: busy ? null : () => Navigator.maybePop(context),
          ),
          title: Text(title),
          actions: [
            CupertinoButton(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              onPressed: busy ? null : save,
              child: saving
                  ? const CupertinoActivityIndicator()
                  : Text(
                      'Save',
                      style: theme.textTheme.titleMedium!.copyWith(
                        color: busy
                            ? theme.disabledColor
                            : theme.colorScheme.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
            ),
          ],
        ),
        body: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 560),
              child: Form(
                key: form,
                autovalidateMode: AutovalidateMode.onUnfocus,
                child: SingleChildScrollView(
                  controller: scroll,
                  keyboardDismissBehavior:
                      ScrollViewKeyboardDismissBehavior.onDrag,
                  padding: EdgeInsets.fromLTRB(gutter, 16, gutter, 24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (error != null)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 16),
                          child: AuthMessage(error!, isError: true),
                        ),
                      if (!business)
                        group('Personal details', [
                          field(
                            'fullName',
                            'Full name',
                            'Your private full name',
                            100,
                            requiredField: true,
                          ),
                          field(
                            'displayName',
                            'Display name',
                            'Name shown to members',
                            60,
                            requiredField: true,
                          ),
                          field(
                            'headline',
                            'Headline',
                            'Your role or specialty',
                            120,
                          ),
                          field(
                            'bio',
                            'About',
                            'Tell members about your work',
                            1000,
                            lines: 3,
                          ),
                        ])
                      else ...[
                        group('Business details', [
                          if (creating)
                            GroupSurface(
                              padding: const EdgeInsets.all(14),
                              child: Column(
                                children: [
                                  if (logo != null)
                                    ClipRRect(
                                      borderRadius: BorderRadius.circular(14),
                                      child: Image.memory(
                                        logo!.bytes,
                                        height: 88,
                                        width: 88,
                                        cacheWidth: 240,
                                        fit: BoxFit.contain,
                                        errorBuilder: (_, _, _) =>
                                            const Text('Preview unavailable'),
                                      ),
                                    ),
                                  TextButton.icon(
                                    onPressed: busy ? null : choose,
                                    icon: const Icon(CupertinoIcons.photo),
                                    label: Text(
                                      picking
                                          ? 'Checking logo…'
                                          : logo == null
                                          ? 'Choose business logo'
                                          : 'Change logo',
                                    ),
                                  ),
                                  Text(
                                    'JPEG, PNG or WebP up to 5 MB',
                                    style: theme.textTheme.bodySmall,
                                  ),
                                ],
                              ),
                            ),
                          field(
                            'businessName',
                            'Business name',
                            'Your business name',
                            160,
                            requiredField: true,
                          ),
                          DropdownButtonFormField<String>(
                            icon: const Icon(
                              CupertinoIcons.chevron_down,
                              size: 17,
                            ),
                            key: anchor('businessType'),
                            initialValue: businessTypes.containsKey(type)
                                ? type
                                : null,
                            decoration: const InputDecoration(
                              labelText: 'Business type',
                              hintText: 'Select a type',
                              errorMaxLines: 3,
                            ),
                            isExpanded: true,
                            itemHeight: null,
                            items: [
                              for (final e in businessTypes.entries)
                                DropdownMenuItem(
                                  value: e.key,
                                  child: Text(e.value),
                                ),
                            ],
                            onChanged: busy
                                ? null
                                : (v) => setState(() => type = v),
                            validator: (v) =>
                                v == null ? 'Select a business type.' : null,
                          ),
                          field(
                            'industry',
                            'Industry',
                            'e.g. Manufacturing',
                            80,
                            requiredField: true,
                          ),
                          field('category', 'Category', 'e.g. Textiles', 80),
                          field(
                            'description',
                            'Description',
                            'What does your business do?',
                            1500,
                            lines: 3,
                          ),
                          field(
                            'productsAndServices',
                            'Products and services',
                            'One per line, up to 25',
                            2024,
                            lines: 3,
                          ),
                          field(
                            'website',
                            'Website',
                            'https://example.com',
                            2048,
                            keyboard: TextInputType.url,
                          ),
                        ]),
                        group('Business contact', [
                          field(
                            'contactEmail',
                            'Contact email',
                            'hello@example.com',
                            254,
                            requiredField: true,
                            keyboard: TextInputType.emailAddress,
                          ),
                          field(
                            'contactPhone',
                            'Contact phone',
                            '+91 98765 43210',
                            16,
                            requiredField: true,
                            keyboard: TextInputType.phone,
                          ),
                          field('gstin', 'GSTIN', 'Only visible to you', 15),
                        ]),
                      ],
                      group(business ? 'Business address' : 'Location', [
                        if (business)
                          field(
                            'addressLine1',
                            'Street address',
                            'Building and street',
                            160,
                            requiredField: true,
                          ),
                        field('city', 'City', 'Mumbai', 80),
                        field('state', 'State or region', 'Maharashtra', 80),
                        field('countryCode', 'Country code', 'IN', 2),
                        if (business)
                          field(
                            'postalCode',
                            'Postal code',
                            '400001',
                            20,
                            requiredField: true,
                          ),
                      ]),
                      group('Privacy', [
                        GroupSurface(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            children: [
                              if (business) ...[
                                audience(
                                  'Business listing',
                                  businessAudience,
                                  (v) => setState(() => businessAudience = v),
                                ),
                                const SizedBox(height: 20),
                                audience(
                                  'Business contact details',
                                  contactAudience,
                                  (v) => setState(() => contactAudience = v),
                                ),
                              ] else ...[
                                toggle(
                                  'Show profile to members',
                                  listed,
                                  (v) => setState(() => listed = v),
                                ),
                                const Divider(height: 24),
                                toggle(
                                  'Share location',
                                  shared,
                                  (v) => setState(() => shared = v),
                                ),
                              ],
                            ],
                          ),
                        ),
                        Text(
                          business
                              ? 'Public listings can appear on the website and in shared links without sign-in. Contact details have their own audience and are only visible where the listing is visible. Your account email, GSTIN and street address stay private.'
                              : 'A private profile also hides your business. Share location to include your city, state and country. Members see your display name.',
                          style: theme.textTheme.bodyMedium!.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ]),
                      HbnPrimaryButton(
                        label: creating ? title : 'Save changes',
                        busy: saving,
                        onPressed: busy ? null : save,
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
