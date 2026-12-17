import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';
import '../network.dart';
import '../auth/session.dart';
import 'profile_api.dart';
import 'profile_editor.dart';

class MyProfile extends StatefulWidget {
  const MyProfile({
    super.key,
    required this.api,
    required this.email,
    required this.logout,
  });
  final ProfileApi api;
  final String email;
  final VoidCallback logout;
  @override
  State<MyProfile> createState() => _MyProfileState();
}

class _MyProfileState extends State<MyProfile> {
  static const member = ProfileKind.personal, business = ProfileKind.business;
  final records = <ProfileKind, Json?>{};
  final errors = <ProfileKind, String>{};
  final loading = <ProfileKind>{};

  @override
  void initState() {
    super.initState();
    refresh();
  }

  Future<void> refresh() async {
    await Future.wait(ProfileKind.values.map(load));
  }

  Future<void> load(ProfileKind kind) async {
    if (loading.contains(kind)) return;
    setState(() {
      loading.add(kind);
      errors.remove(kind);
    });
    try {
      records[kind] = await widget.api.read(kind);
    } catch (e) {
      errors[kind] = failure(e);
    } finally {
      if (mounted) setState(() => loading.remove(kind));
    }
  }

  Future<void> edit(ProfileKind kind) async {
    final result = await Navigator.push<Json>(
      context,
      CupertinoPageRoute(
        fullscreenDialog: true,
        builder: (_) =>
            ProfileEditor(api: widget.api, kind: kind, initial: records[kind]),
      ),
    );
    if (!mounted || result == null) return;
    setState(() => records[kind] = result);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          kind == member ? 'Profile saved' : 'Business details saved',
        ),
        behavior: SnackBarBehavior.floating,
      ),
    );
    // The business endpoint may also provision a personal profile on first save.
    if (kind == business && records[member] == null) await load(member);
  }

  Future<void> signOut() async {
    final confirmed = await showCupertinoModalPopup<bool>(
      context: context,
      builder: (context) => CupertinoActionSheet(
        title: const Text('Sign out of HBN?'),
        message: Text(widget.email),
        actions: [
          CupertinoActionSheetAction(
            isDestructiveAction: true,
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Sign out'),
          ),
        ],
        cancelButton: CupertinoActionSheetAction(
          isDefaultAction: true,
          onPressed: () => Navigator.pop(context, false),
          child: const Text('Cancel'),
        ),
      ),
    );
    if (confirmed == true && mounted) {
      Navigator.pop(context);
      widget.logout();
    }
  }

  Widget section(ProfileKind kind, Widget Function(Json?) content) {
    if (errors.containsKey(kind)) {
      return GroupSurface(
        child: MemberStatus(
          kind == member
              ? 'Couldn’t load your profile'
              : 'Couldn’t load business details',
          icon: CupertinoIcons.exclamationmark_circle,
          detail: errors[kind],
          retry: () => load(kind),
        ),
      );
    }
    if (loading.contains(kind) || !records.containsKey(kind)) {
      return const GroupSurface(child: MemberLoading());
    }
    return content(records[kind]);
  }

  static String location(Json? data) => ['city', 'state', 'countryCode']
      .map((key) => data?[key] as String? ?? '')
      .where((s) => s.isNotEmpty)
      .join(', ');

  Widget personal(Json? data) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final name =
        data?['displayName'] as String? ?? data?['fullName'] as String? ?? '';
    final initials = name
        .trim()
        .split(RegExp(r'\s+'))
        .where((s) => s.isNotEmpty)
        .take(2)
        .map((s) => s.characters.first)
        .join()
        .toUpperCase();
    final headline = data?['headline'] as String? ?? '';
    final city = location(data);
    final bio = data?['bio'] as String? ?? '';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: DecoratedBox(
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(
                color: colors.primary.withValues(alpha: .4),
                width: 1.5,
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.all(4),
              child: CircleAvatar(
                radius: 42,
                backgroundColor: colors.primaryContainer,
                foregroundColor: colors.primary,
                child: initials.isEmpty
                    ? const Icon(CupertinoIcons.person_fill, size: 38)
                    : Padding(
                        padding: const EdgeInsets.all(10),
                        child: FittedBox(
                          child: Text(
                            initials,
                            style: const TextStyle(
                              fontSize: 32,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 14),
        Semantics(
          header: true,
          child: Text(
            name.isEmpty ? 'Set up your profile' : name,
            textAlign: TextAlign.center,
            style: theme.textTheme.headlineSmall!.copyWith(
              fontWeight: FontWeight.w800,
              letterSpacing: -.65,
            ),
          ),
        ),
        if (headline.isNotEmpty || data == null) ...[
          const SizedBox(height: 4),
          Text(
            data == null ? 'Introduce yourself to the network.' : headline,
            textAlign: TextAlign.center,
            style: theme.textTheme.bodyLarge,
          ),
        ],
        if (city.isNotEmpty) ...[
          const SizedBox(height: 6),
          Text(
            city,
            textAlign: TextAlign.center,
            style: theme.textTheme.bodyMedium!.copyWith(
              color: colors.onSurfaceVariant,
            ),
          ),
        ],
        const SizedBox(height: 16),
        Center(
          child: FilledButton.icon(
            style: FilledButton.styleFrom(
              minimumSize: const Size(150, 48),
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
            ),
            icon: const Icon(CupertinoIcons.pencil, size: 20),
            label: Text(data == null ? 'Create profile' : 'Edit profile'),
            onPressed: () => edit(member),
          ),
        ),
        if (data != null) ...[
          const SizedBox(height: 24),
          GroupSurface(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'About',
                  style: theme.textTheme.titleMedium!.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  bio.isEmpty
                      ? 'Add a short introduction in Edit profile.'
                      : bio,
                  style: theme.textTheme.bodyLarge!.copyWith(
                    color: bio.isEmpty
                        ? colors.onSurfaceVariant
                        : colors.onSurface,
                  ),
                ),
                const Divider(height: 28),
                _info(
                  data['visibility'] == 'members'
                      ? CupertinoIcons.person_2
                      : CupertinoIcons.lock,
                  data['visibility'] == 'members'
                      ? 'Visible to members'
                      : 'Private profile',
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _info(IconData icon, String text) {
    final theme = Theme.of(context);
    return Row(
      children: [
        Icon(icon, size: 19, color: theme.colorScheme.onSurfaceVariant),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            text,
            style: theme.textTheme.bodyMedium!.copyWith(height: 1.4),
          ),
        ),
      ],
    );
  }

  Widget company(Json? data) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final summary = [
      data?['industry'],
      data?['category'],
      businessTypes[data?['businessType']],
    ].whereType<String>().where((s) => s.isNotEmpty).join(' · ');
    final description = data?['description'] as String? ?? '';
    final services = (data?['productsAndServices'] as List?)?.join(' · ') ?? '';
    final status = const {
      'not_submitted': 'Not submitted',
      'verified': 'Verified',
      'pending': 'Pending',
      'rejected': 'Rejected',
    }[data?['verificationStatus']];
    final details = <IconData, String>{
      CupertinoIcons.location: location(data),
      CupertinoIcons.globe: data?['website'] ?? '',
      CupertinoIcons.envelope: data?['contactEmail'] ?? '',
      CupertinoIcons.phone: data?['contactPhone'] ?? '',
    };
    return GroupSurface(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  color: colors.primaryContainer,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(
                  CupertinoIcons.briefcase_fill,
                  color: colors.primary,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      data?['businessName'] ?? 'Add your business',
                      style: theme.textTheme.titleMedium!.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if (summary.isNotEmpty)
                      Text(
                        summary,
                        style: theme.textTheme.bodyMedium!.copyWith(
                          color: colors.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
          if (description.isNotEmpty || data == null) ...[
            const SizedBox(height: 12),
            Text(
              data == null
                  ? 'Share what you offer and choose who can see your contact details.'
                  : description,
              style: theme.textTheme.bodyLarge,
            ),
          ],
          if (services.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(services),
          ],
          if (data != null) ...[
            for (final entry in details.entries)
              if (entry.value.isNotEmpty) ...[
                const SizedBox(height: 12),
                _info(entry.key, entry.value),
              ],
            if (status != null) ...[
              const SizedBox(height: 12),
              _info(
                status == 'Verified'
                    ? CupertinoIcons.checkmark_seal_fill
                    : CupertinoIcons.checkmark_seal,
                'Verification · $status',
              ),
            ],
            const SizedBox(height: 12),
            _info(
              CupertinoIcons.lock,
              data['visibility'] != 'members' ||
                      records[member]?['visibility'] == 'private'
                  ? 'Private business'
                  : data['contactVisibility'] == 'members'
                  ? 'Contact sharing enabled'
                  : 'Contact details are private',
            ),
          ],
          const Divider(height: 20),
          TextButton.icon(
            onPressed: () => edit(business),
            icon: Icon(
              data == null ? CupertinoIcons.plus : CupertinoIcons.pencil,
              size: 20,
            ),
            label: Text(
              data == null ? 'Add business' : 'Edit business details',
              textAlign: TextAlign.center,
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final gutter = HbnTheme.gutter(MediaQuery.sizeOf(context).width);
    return Scaffold(
      appBar: AppBar(
        title: const Text('My profile'),
        leading: BackButton(color: theme.colorScheme.primary),
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 600),
            child: RefreshIndicator.adaptive(
              onRefresh: refresh,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: EdgeInsets.fromLTRB(gutter, 12, gutter, 32),
                children: [
                  section(member, personal),
                  const SizedBox(height: 24),
                  Text(
                    'Business details',
                    style: theme.textTheme.titleLarge!.copyWith(
                      fontWeight: FontWeight.w700,
                      letterSpacing: -.45,
                    ),
                  ),
                  const SizedBox(height: 12),
                  section(business, company),
                  const SizedBox(height: 24),
                  Text(
                    'Account',
                    style: theme.textTheme.titleLarge!.copyWith(
                      fontWeight: FontWeight.w700,
                      letterSpacing: -.45,
                    ),
                  ),
                  const SizedBox(height: 12),
                  GroupSurface(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 6),
                    child: Column(
                      children: [
                        _info(CupertinoIcons.envelope, widget.email),
                        const Divider(height: 20),
                        TextButton(
                          style: TextButton.styleFrom(
                            foregroundColor: theme.colorScheme.error,
                          ),
                          onPressed: signOut,
                          child: const Text('Sign out'),
                        ),
                      ],
                    ),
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
