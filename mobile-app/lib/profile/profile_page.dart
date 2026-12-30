import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

import '../core/member_widgets.dart';
import '../core/theme/app_theme.dart';
import '../network.dart';
import '../auth/session.dart';
import 'profile_api.dart';
import 'profile_editor.dart';

import '../feed/feed.dart';
import 'people_page.dart';
import 'profile_photo.dart';
import 'reviews_page.dart';
import 'profile_share.dart';

void openMember(BuildContext context, Timeline model, String userId) {
  Navigator.push(
    context,
    CupertinoPageRoute<void>(
      builder: (_) => Scaffold(
        appBar: AppBar(title: const Text('Member profile')),
        body: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 620),
              child: MyProfile(
                api: ProfileApi(model.api.session, model.api.client),
                model: model,
                peer: userId,
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

class MyProfile extends StatefulWidget {
  const MyProfile({
    super.key,
    required this.api,
    required this.model,
    this.photo,
    this.peer,
  });
  final ProfileApi api;
  final Timeline model;
  final ProfilePhoto? photo;
  final String? peer;
  @override
  State<MyProfile> createState() => _MyProfileState();
}

class _MyProfileState extends State<MyProfile> {
  static const member = ProfileKind.personal, business = ProfileKind.business;
  final records = <ProfileKind, Json?>{};
  final errors = <ProfileKind, String>{};
  final loading = <ProfileKind>{};
  bool get mine => widget.peer == null;
  String get owner => widget.peer ?? widget.api.session.userId;
  final posts = <String, Json>{};
  final totals = <String, int>{};
  final cursors = <String, String?>{};
  final pending = <String>{}, failed = <String>{};
  bool about = false;
  String? ownMembershipBadge;
  @override
  void initState() {
    super.initState();
    refresh();
  }

  Future<void> refresh() async {
    widget.model.api.invalidateBusinessLogo(owner);
    await Future.wait([
      load(member),
      load(business),
      if (mine) loadMembership(),
      loadPage('posts'),
      if (mine) ...[loadPage('followers'), loadPage('following')],
    ]);
  }

  Future<void> loadMembership() async {
    try {
      final current = await widget.api.session.get('membership/me');
      if (mounted) {
        setState(
          () => ownMembershipBadge = current['tier'] == 'premium'
              ? 'premium'
              : null,
        );
      }
    } on Problem {
      if (mounted) setState(() => ownMembershipBadge = null);
    }
  }

  Future<void> loadPage(String key, {bool more = false}) async {
    if (!pending.add(key)) return;
    setState(() => failed.remove(key));
    final isPosts = key == 'posts';
    String? cursor = more ? cursors[key] : null;
    var total = more ? totals[key] ?? 0 : 0;
    final batch = <String, Json>{};
    try {
      // Only the signed-in feed and private follower lists are supported by the live API.
      // Bound each pass and let the member explicitly load another batch.
      for (var i = 0; i < 3 && mounted; i++) {
        final query = Uri(
          queryParameters: {
            'limit': '50',
            (isPosts ? 'cursor' : 'before'): ?cursor,
          },
        ).query;
        final page = await widget.api.session.get(
          "${isPosts ? 'posts/feed' : key}?$query",
        );
        if (!mounted) return;
        final items = (page['items'] as List).cast<Json>();
        if (isPosts) {
          for (final row in items.where(
            (r) => r['authorId'] == owner && r['staffAuthored'] != true,
          )) {
            batch[row['id']] = row;
          }
        } else {
          total += items.length;
        }
        final next = page['nextCursor'] as String?;
        if (next != null && next == cursor) throw const Problem('Invalid page');
        cursor = next;
        if (cursor == null) break;
      }
      if (!mounted) return;
      if (isPosts) {
        if (!more) posts.clear();
        posts.addAll(batch);
        total = posts.length;
      }
      cursors[key] = cursor;
      totals[key] = total;
    } catch (_) {
      failed.add(key);
    } finally {
      if (mounted) setState(() => pending.remove(key));
    }
  }

  Future<void> load(ProfileKind kind) async {
    if (!loading.add(kind)) return;
    setState(() => errors.remove(kind));
    try {
      if (mine) {
        records[kind] = await widget.api.read(kind);
      } else {
        final data = await widget.api.session.get(
          'members/${Uri.encodeComponent(owner)}/${kind.path}',
        );
        if (data['userId'] != owner) {
          throw const Problem('Profile unavailable.');
        }
        records[kind] = data;
      }
    } catch (e) {
      if (!mine && e is Problem && e.status == 404) {
        records[kind] = null;
      } else {
        errors[kind] = failure(e);
      }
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
    if (kind == business) widget.model.api.invalidateBusinessLogo(owner);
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
      return Skeleton(
        kind == member ? LoadingShape.profile : LoadingShape.details,
      );
    }
    return content(records[kind]);
  }

  static String location(Json? data) => ['city', 'state', 'countryCode']
      .map((key) => data?[key] as String? ?? '')
      .where((s) => s.isNotEmpty)
      .join(', ');

  Widget stat(String key, String label) {
    final theme = Theme.of(context);
    final value = totals[key];
    final more = cursors[key] != null;
    final caption = failed.contains(key)
        ? 'Retry'
        : value == null
        ? '…'
        : '$value${more ? '+' : ''}';
    return Expanded(
      child: CupertinoButton(
        padding: const EdgeInsets.symmetric(vertical: 6),
        onPressed: () {
          if (failed.contains(key)) {
            loadPage(key, more: more);
            return;
          }
          if (key == 'posts') {
            setState(() => about = false);
            return;
          }
          Navigator.push(
            context,
            CupertinoPageRoute<void>(
              builder: (_) =>
                  PeoplePage(widget.model, followers: key == 'followers'),
            ),
          );
        },
        child: Column(
          children: [
            Text(
              caption,
              style: theme.textTheme.titleLarge!.copyWith(
                fontWeight: FontWeight.w800,
                color: failed.contains(key) ? theme.colorScheme.primary : null,
              ),
            ),
            Text(
              label,
              textAlign: TextAlign.center,
              style: theme.textTheme.bodySmall,
            ),
          ],
        ),
      ),
    );
  }

  Widget personal(Json? data) {
    final theme = Theme.of(context);
    final c = theme.colorScheme;
    final name =
        data?['displayName'] ?? data?['fullName'] ?? 'Set up your profile';
    final headline = data?['headline'] ?? '';
    final bio = data?['bio'] ?? '';
    final large =
        MediaQuery.textScalerOf(context).scale(14) > 15 ||
        MediaQuery.sizeOf(context).width < 380;
    final counts = Row(
      children: [
        stat('posts', 'Posts'),
        if (mine) ...[
          stat('followers', 'Followers'),
          stat('following', 'Following'),
        ],
      ],
    );
    final picture = mine
        ? Semantics(
            button: true,
            label: 'Change profile photo',
            child: GestureDetector(
              onTap: () => widget.photo?.change(context),
              child: Stack(
                children: [
                  MemberPicture(
                    api: widget.model.api,
                    userId: owner,
                    size: 84,
                    photo: widget.photo,
                  ),
                  Positioned(
                    right: 0,
                    bottom: 0,
                    child: Container(
                      padding: const EdgeInsets.all(4),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: c.primary,
                        border: Border.all(color: c.surface, width: 2),
                      ),
                      child: Icon(
                        CupertinoIcons.camera_fill,
                        color: c.onPrimary,
                        size: 15,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          )
        : MemberPicture(api: widget.model.api, userId: owner, size: 84);
    return GroupSurface(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (large) ...[
            Center(child: picture),
            const SizedBox(height: 10),
            counts,
          ] else
            Row(
              children: [
                picture,
                const SizedBox(width: 8),
                Expanded(child: counts),
              ],
            ),
          const SizedBox(height: 14),
          Semantics(
            header: true,
            child: Text(
              name,
              style: theme.textTheme.titleLarge!.copyWith(
                fontWeight: FontWeight.w800,
                letterSpacing: -.45,
              ),
            ),
          ),
          if ((mine ? ownMembershipBadge : data?['membershipBadge']) ==
              'premium') ...[
            const SizedBox(height: 6),
            Align(
              alignment: Alignment.centerLeft,
              child: Chip(
                avatar: Icon(
                  CupertinoIcons.star_circle_fill,
                  size: 18,
                  color: c.primary,
                ),
                label: const Text('Premium member'),
                backgroundColor: c.primaryContainer,
                side: BorderSide.none,
              ),
            ),
          ],
          if (headline.isNotEmpty)
            Text(
              headline,
              style: theme.textTheme.bodyMedium!.copyWith(
                color: c.onSurfaceVariant,
              ),
            ),
          if (bio.isNotEmpty || data == null) ...[
            const SizedBox(height: 8),
            Text(
              data == null ? 'Introduce yourself to the network.' : bio,
              style: theme.textTheme.bodyLarge,
              maxLines: about ? null : 4,
              overflow: about ? null : TextOverflow.ellipsis,
            ),
          ],
          if (mine) ...[
            const SizedBox(height: 14),
            FilledButton.icon(
              onPressed: () => edit(member),
              icon: const Icon(CupertinoIcons.pencil, size: 19),
              label: Text(data == null ? 'Create profile' : 'Edit profile'),
            ),
          ],
          if (data != null) ...[
            const SizedBox(height: 8),
            TextButton.icon(
              onPressed: () => Navigator.push<void>(
                context,
                CupertinoPageRoute(
                  builder: (_) => ReviewsPage(widget.api.session, owner),
                ),
              ),
              icon: const Icon(CupertinoIcons.star),
              label: const Text('View member reviews'),
            ),
          ],
          if (cursors.values.any((v) => v != null))
            TextButton(
              onPressed: pending.isNotEmpty
                  ? null
                  : () => Future.wait([
                      for (final e in cursors.entries)
                        if (e.value != null) loadPage(e.key, more: true),
                    ]),
              child: const Text('Load more to finish counts'),
            ),
        ],
      ),
    );
  }

  Widget details(Json data) {
    final place = location(data);
    return GroupSurface(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (mine &&
              (data['fullName'] ?? '') != '' &&
              data['fullName'] != data['displayName'])
            _info(CupertinoIcons.person, data['fullName']),
          if (place.isNotEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: _info(CupertinoIcons.location, place),
            ),
          if (mine) ...[
            const Divider(height: 24),
            _info(
              CupertinoIcons.lock,
              data['visibility'] == 'members'
                  ? 'Profile visible to members'
                  : 'Private profile',
            ),
            const SizedBox(height: 8),
            _info(
              CupertinoIcons.location,
              data['locationVisibility'] == 'members'
                  ? 'Location sharing enabled'
                  : 'Location is private',
            ),
          ] else if (place.isEmpty)
            _info(CupertinoIcons.person, data['displayName']),
        ],
      ),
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
            if (data['publicBusinessId'] is String) ...[
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: () => showBusinessShare(
                  context,
                  businessId: data['publicBusinessId'] as String,
                  businessName:
                      data['businessName'] as String? ?? 'HBN business',
                ),
                icon: const Icon(CupertinoIcons.qrcode),
                label: const Text('Share public business profile'),
              ),
            ],
            if (mine) ...[
              const SizedBox(height: 12),
              _info(
                CupertinoIcons.lock,
                data['visibility'] == 'public'
                    ? 'Public business listing'
                    : data['visibility'] == 'members'
                    ? 'Business visible to members'
                    : 'Private business',
              ),
            ],
          ],
          if (mine) ...[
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
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final gutter = HbnTheme.gutter(MediaQuery.sizeOf(context).width);
    final rows = posts.values.toList();
    final unavailable =
        !mine &&
        records[member] == null &&
        !loading.contains(member) &&
        !errors.containsKey(member);
    final summary = section(
      member,
      (data) => unavailable
          ? const MemberStatus(
              'Profile unavailable',
              icon: CupertinoIcons.lock,
              detail: 'This member may have changed their privacy settings.',
            )
          : personal(data),
    );
    final header = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        summary,
        if (!unavailable &&
            (mine ||
                (records[member] != null &&
                    errors[member] == null &&
                    !loading.contains(member)))) ...[
          const SizedBox(height: 18),
          CupertinoSlidingSegmentedControl<bool>(
            groupValue: about,
            thumbColor: theme.colorScheme.surface,
            backgroundColor: theme.colorScheme.onSurface.withValues(alpha: .08),
            onValueChanged: (value) {
              if (value != null) setState(() => about = value);
            },
            children: {
              for (final e in {false: 'Posts', true: 'About'}.entries)
                e.key: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  child: Text(
                    e.value,
                    style: theme.textTheme.titleSmall!.copyWith(
                      color: about == e.key
                          ? theme.colorScheme.primary
                          : theme.colorScheme.onSurfaceVariant,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
            },
          ),
          const SizedBox(height: 18),
          if (about) ...[
            if (records[member] != null && errors[member] == null) ...[
              Text(
                'Personal details',
                style: theme.textTheme.titleLarge!.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 12),
              details(records[member]!),
              const SizedBox(height: 24),
            ],
            Text(
              'Business details',
              style: theme.textTheme.titleLarge!.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 12),
            section(
              business,
              (data) => data == null && !mine
                  ? const MemberStatus(
                      'No shared business details',
                      icon: CupertinoIcons.briefcase,
                    )
                  : company(data),
            ),
          ],
        ],
      ],
    );
    final showPosts =
        !about &&
        (mine ||
            (records[member] != null &&
                errors[member] == null &&
                !loading.contains(member)));
    return RefreshIndicator.adaptive(
      onRefresh: refresh,
      child: ListenableBuilder(
        listenable: widget.model,
        builder: (_, _) => ListView.builder(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: EdgeInsets.fromLTRB(gutter, 12, gutter, 32),
          itemCount: showPosts ? rows.length + 2 : 1,
          itemBuilder: (_, i) {
            if (i == 0) return header;
            if (i <= rows.length) {
              final row = rows[i - 1];
              return PostCard(
                widget.model,
                row,
                photo: widget.photo,
                key: ValueKey(row['id']),
              );
            }
            if (pending.contains('posts')) {
              return const Skeleton(LoadingShape.post);
            }
            if (failed.contains('posts')) {
              return MemberStatus(
                'Couldn’t load posts',
                icon: CupertinoIcons.wifi_slash,
                retry: () => loadPage('posts', more: cursors['posts'] != null),
              );
            }
            if (cursors['posts'] != null) {
              return TextButton(
                onPressed: () => loadPage('posts', more: true),
                child: const Text('Load older posts'),
              );
            }
            if (rows.isEmpty) {
              return MemberStatus(
                'No posts yet',
                icon: CupertinoIcons.square_grid_2x2,
                detail: mine ? 'Tap + to share your first update.' : null,
              );
            }
            return const SizedBox.shrink();
          },
        ),
      ),
    );
  }
}
