import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'core/member_widgets.dart';
import 'core/theme/app_theme.dart';
import 'feed/feed.dart';
import 'network.dart';
import 'profile/account_info.dart';
import 'profile/referrals_page.dart';
import 'profile/requirements_page.dart';
import 'profile/business_leads_page.dart';
import 'profile/networking_page.dart';
import 'profile/city_groups_page.dart';
import 'profile/education_page.dart';
import 'profile/people_page.dart';
import 'profile/connections_page.dart';
import 'profile/notifications_page.dart';
import 'profile/delete_request.dart';

enum Destination {
  profile('Profile & privacy', CupertinoIcons.person_crop_circle),
  saved('Saved', CupertinoIcons.bookmark),
  posts('My posts', CupertinoIcons.doc_text),
  chats('Chats', CupertinoIcons.chat_bubble_2),
  find('Find members', CupertinoIcons.search);

  const Destination(this.title, this.icon);
  final String title;
  final IconData icon;
}

class SettingsPage extends StatelessWidget {
  const SettingsPage({
    required this.model,
    required this.email,
    required this.logout,
    super.key,
  });
  final Timeline model;
  final String email;
  final VoidCallback logout;
  Future<void> signOut(BuildContext context) async {
    final confirmed = await showCupertinoModalPopup<bool>(
      context: context,
      builder: (ctx) => CupertinoActionSheet(
        title: const Text('Sign out of HBN?'),
        message: Text(email),
        actions: [
          CupertinoActionSheetAction(
            isDestructiveAction: true,
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Sign out'),
          ),
        ],
        cancelButton: CupertinoActionSheetAction(
          onPressed: () => Navigator.pop(ctx, false),
          child: const Text('Cancel'),
        ),
      ),
    );
    if (confirmed == true && context.mounted) {
      Navigator.pop(context);
      logout();
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    Widget extra(
      String label,
      IconData icon,
      Widget page, {
      bool danger = false,
    }) => ListTile(
      leading: Icon(icon, color: danger ? colors.error : colors.primary),
      title: Text(
        label,
        style: theme.textTheme.bodyLarge!.copyWith(
          color: danger ? colors.error : colors.onSurface,
        ),
      ),
      trailing: Icon(
        CupertinoIcons.chevron_right,
        size: 16,
        color: colors.onSurfaceVariant,
      ),
      onTap: () => Navigator.push(
        context,
        CupertinoPageRoute<void>(builder: (_) => page),
      ),
    );
    Widget group(String label, List<Destination> items) => Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(
            header: true,
            child: Text(
              label,
              style: theme.textTheme.titleMedium!.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          const SizedBox(height: 10),
          GroupSurface(
            child: Column(
              children: [
                for (final d in items) ...[
                  if (d != items.first) const Divider(indent: 64, height: 1),
                  CupertinoButton(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                    onPressed: () => Navigator.pop(context, d),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 17,
                          backgroundColor: colors.primaryContainer,
                          child: Icon(d.icon, size: 20, color: colors.primary),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            d.title,
                            style: theme.textTheme.bodyLarge,
                          ),
                        ),
                        Icon(
                          CupertinoIcons.chevron_right,
                          size: 17,
                          color: colors.onSurfaceVariant,
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 600),
            child: ListView(
              padding: EdgeInsets.all(
                HbnTheme.gutter(MediaQuery.sizeOf(context).width),
              ),
              children: [
                group('Account', [Destination.profile]),
                group('Your activity', [Destination.saved, Destination.posts]),
                group('Network', [Destination.chats, Destination.find]),
                GroupSurface(
                  child: Column(
                    children: [
                      extra(
                        'Connections',
                        CupertinoIcons.person_2_fill,
                        ConnectionsPage(model),
                      ),
                      extra(
                        'Followers',
                        CupertinoIcons.person_2,
                        PeoplePage(model, followers: true),
                      ),
                      extra(
                        'Following',
                        CupertinoIcons.person_add,
                        PeoplePage(model, followers: false),
                      ),
                      extra(
                        'Notifications',
                        CupertinoIcons.bell,
                        NotificationsPage(model),
                      ),
                      extra(
                        'Invite businesses',
                        CupertinoIcons.gift,
                        ReferralsPage(model.api.session),
                      ),
                      extra(
                        'Business requirements',
                        CupertinoIcons.doc_text,
                        RequirementsPage(model.api.session),
                      ),
                      extra(
                        'Business leads',
                        CupertinoIcons.briefcase,
                        BusinessLeadsPage(model.api.session),
                      ),
                      extra(
                        'Networking activity',
                        CupertinoIcons.person_2_square_stack,
                        NetworkingPage(model.api.session),
                      ),
                      extra(
                        'City groups & events',
                        CupertinoIcons.map_pin_ellipse,
                        CityGroupsPage(model.api.session),
                      ),
                      extra(
                        'Learning & credits',
                        CupertinoIcons.book,
                        EducationPage(model.api.session),
                      ),
                      extra(
                        'Membership',
                        CupertinoIcons.star,
                        AccountInfo(model.api.session, membership: true),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
                Text(
                  'Account management',
                  style: theme.textTheme.titleMedium!.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 10),
                GroupSurface(
                  child: extra(
                    'Delete account',
                    CupertinoIcons.trash,
                    const DeleteRequest(),
                    danger: true,
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  email,
                  textAlign: TextAlign.center,
                  style: theme.textTheme.bodyMedium,
                ),
                const SizedBox(height: 10),
                OutlinedButton.icon(
                  onPressed: () => signOut(context),
                  icon: const Icon(CupertinoIcons.square_arrow_right),
                  label: const Text('Sign out'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: colors.error,
                    minimumSize: const Size(48, 52),
                  ),
                ),
                const SizedBox(height: 16),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class LibraryPage extends StatefulWidget {
  const LibraryPage({
    super.key,
    required this.model,
    required this.saved,
    required this.create,
  });
  final Timeline model;
  final bool saved;
  final VoidCallback create;
  @override
  State<LibraryPage> createState() => _LibraryPageState();
}

class _LibraryPageState extends State<LibraryPage> {
  final scroll = ScrollController();
  @override
  void dispose() {
    scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Your activity')),
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 620),
          child: ListenableBuilder(
            listenable: widget.model,
            builder: (_, _) =>
                Feed(widget.model, widget.saved ? 2 : 3, scroll, widget.create),
          ),
        ),
      ),
    ),
  );
}
