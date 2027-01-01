import 'package:flutter/material.dart';
import 'dart:async';
import 'package:flutter/cupertino.dart';
import 'core/theme/app_theme.dart';
import 'core/member_widgets.dart';
import 'package:flutter/services.dart';
import 'network.dart';
import 'chat/inbox.dart';
import 'settings.dart';
import 'profile/profile_api.dart';
import 'profile/profile_page.dart';
import 'profile/profile_photo.dart';
import 'feed/composer.dart';
import 'feed/social.dart';
import 'auth/gate.dart';
import 'feed/feed.dart';
import 'directory/directory.dart';
import 'dashboard/dashboard_page.dart';
import 'profile/billing_page.dart';
import 'profile/membership_prompt.dart';
import 'profile/business_leads_page.dart';
import 'profile/city_groups_page.dart';
import 'profile/connections_page.dart';
import 'profile/delete_request.dart';
import 'profile/education_page.dart';
import 'profile/networking_page.dart';
import 'profile/notifications_page.dart';
import 'profile/people_page.dart';
import 'profile/referrals_page.dart';
import 'profile/requirements_page.dart';

void main() => runApp(const HbnApp());

class HbnApp extends StatelessWidget {
  const HbnApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'HBN Members',
    debugShowCheckedModeBanner: false,
    theme: HbnTheme.light,
    darkTheme: HbnTheme.dark,
    themeAnimationDuration: HbnTheme.slide,
    themeAnimationCurve: Curves.easeInOutCubic,
    home: AuthGate(
      home: (email, logout, session) =>
          Home(email: email, logout: logout, api: Social(session)),
    ),
  );
}

class Home extends StatefulWidget {
  final String email;
  final VoidCallback logout;
  final Social api;
  final DashboardFetch? dashboardFetch;
  const Home({
    super.key,
    required this.api,
    required this.email,
    required this.logout,
    this.dashboardFetch,
  });
  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  late final model = Timeline(widget.api);
  final scroll = ScrollController();
  int tab = 0;
  int direction = 1;
  late final photo = ProfilePhoto(widget.api.session.vault, widget.api.me)
    ..restore();
  late final Timer timer;
  @override
  void initState() {
    super.initState();
    scroll.addListener(() {
      if (tab == 1 &&
          scroll.hasClients &&
          scroll.position.extentAfter < 300 &&
          model.error == null) {
        model.load(more: true);
      }
    });
    timer = Timer.periodic(const Duration(minutes: 30), (_) {
      if (WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed &&
          ModalRoute.of(context)?.isCurrent == true &&
          tab == 1 &&
          scroll.hasClients &&
          scroll.offset < 20) {
        model.load();
      }
    });
  }

  @override
  void dispose() {
    timer.cancel();
    photo.dispose();
    scroll.dispose();
    model.dispose();
    super.dispose();
  }

  void select(int i) {
    FocusScope.of(context).unfocus();
    if (scroll.hasClients) scroll.jumpTo(0);
    if (i != tab) {
      setState(() {
        direction = i > tab ? 1 : -1;
        tab = i;
      });
      if (i == 1 && model.posts.isEmpty && !model.loading) model.load();
    }
  }

  Future<void> create() async {
    final result = await Navigator.push(
      context,
      CupertinoPageRoute<Map<String, dynamic>>(
        fullscreenDialog: true,
        builder: (_) => Composer(model.api),
      ),
    );
    if (result != null && mounted) {
      model.insert(result);
      select(1);
    }
  }

  Future<void> settings() async {
    final choice = await Navigator.push<Destination>(
      context,
      CupertinoPageRoute(
        builder: (_) => SettingsPage(
          model: model,
          email: widget.email,
          logout: widget.logout,
        ),
      ),
    );
    if (!mounted || choice == null) return;
    switch (choice) {
      case Destination.profile:
        select(3);
      case Destination.chats:
        select(2);
      case Destination.find:
        await openPage(
          Scaffold(
            appBar: AppBar(title: const Text('Find members')),
            body: Directory(model),
          ),
        );
      case Destination.saved:
      case Destination.posts:
        await Navigator.push<void>(
          context,
          CupertinoPageRoute(
            builder: (context) => LibraryPage(
              model: model,
              saved: choice == Destination.saved,
              create: () {
                Navigator.pop(context);
                create();
              },
            ),
          ),
        );
    }
  }

  Future<void> openPage(Widget page) =>
      Navigator.push<void>(context, CupertinoPageRoute(builder: (_) => page));

  Future<void> dashboardAction(DashboardAction action) async {
    final session = widget.api.session;
    switch (action) {
      case DashboardAction.feed:
        select(1);
      case DashboardAction.find:
        await openPage(
          Scaffold(
            appBar: AppBar(title: const Text('Find members')),
            body: Directory(model),
          ),
        );
      case DashboardAction.post:
        await create();
      case DashboardAction.chats:
        select(2);
      case DashboardAction.profile:
        select(3);
      case DashboardAction.notifications:
        await openPage(NotificationsPage(model));
      case DashboardAction.connections:
        await openPage(ConnectionsPage(model));
      case DashboardAction.referrals:
        await openPage(ReferralsPage(session));
      case DashboardAction.requirements:
        await openPage(RequirementsPage(session));
      case DashboardAction.leads:
        await openPage(BusinessLeadsPage(session));
      case DashboardAction.networking:
        await openPage(NetworkingPage(session));
      case DashboardAction.groups:
        await openPage(CityGroupsPage(session));
      case DashboardAction.education:
        await openPage(EducationPage(session));
      case DashboardAction.membership:
        await openPage(BillingPage(session));
      case DashboardAction.saved:
      case DashboardAction.myPosts:
        if (action == DashboardAction.myPosts &&
            model.posts.isEmpty &&
            !model.loading) {
          unawaited(model.load());
        }
        await openPage(
          LibraryPage(
            model: model,
            saved: action == DashboardAction.saved,
            create: create,
          ),
        );
      case DashboardAction.followers:
      case DashboardAction.following:
        await openPage(
          PeoplePage(model, followers: action == DashboardAction.followers),
        );
      case DashboardAction.settings:
        await settings();
      case DashboardAction.deleteAccount:
        await openPage(const DeleteRequest());
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final reduced = MediaQuery.disableAnimationsOf(context);
    final keyboard = MediaQuery.viewInsetsOf(context).bottom > 0;
    final width = MediaQuery.sizeOf(context).width;
    final gutter = HbnTheme.gutter(width);
    final page = Scaffold(
      body: SafeArea(
        bottom: keyboard,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 620),
            child: Column(
              children: [
                if (!keyboard)
                  Padding(
                    padding: EdgeInsets.only(
                      left: gutter,
                      right: gutter - 6,
                      top: 4,
                    ),
                    child: Row(
                      children: [
                        const HbnBrandMark(size: 34),
                        const SizedBox(width: 9),
                        Expanded(
                          child: Text(
                            tab == 3
                                ? 'My profile'
                                : tab == 0
                                ? 'Dashboard'
                                : 'HBN',
                            style: theme.textTheme.titleLarge!.copyWith(
                              fontWeight: FontWeight.w800,
                              letterSpacing: -.7,
                            ),
                          ),
                        ),
                        if (tab == 0)
                          IconButton(
                            tooltip: 'Settings',
                            onPressed: settings,
                            icon: Icon(
                              CupertinoIcons.gear_alt,
                              size: 27,
                              color: colors.primary,
                            ),
                          ),
                      ],
                    ),
                  ),
                Expanded(
                  child: ListenableBuilder(
                    listenable: model,
                    builder: (_, _) => TweenAnimationBuilder<double>(
                      key: ValueKey(tab),
                      duration: reduced ? Duration.zero : HbnTheme.step,
                      curve: Curves.easeOutCubic,
                      tween: Tween(begin: 0, end: 1),
                      builder: (_, value, child) => Transform.translate(
                        offset: Offset(direction * (1 - value) * 28, 0),
                        child: Opacity(
                          opacity: .32 + value * .68,
                          child: child,
                        ),
                      ),
                      child: switch (tab) {
                        0 => DashboardPage(
                          session: widget.api.session,
                          fetch: widget.dashboardFetch,
                          onAction: (action) =>
                              unawaited(dashboardAction(action)),
                        ),
                        1 => Feed(model, 0, scroll, create, photo: photo),
                        2 => Inbox(model.api),
                        3 => MyProfile(
                          model: model,
                          photo: photo,
                          api: ProfileApi(
                            widget.api.session,
                            widget.api.client,
                          ),
                        ),
                        _ => const SizedBox.shrink(),
                      },
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      bottomNavigationBar: keyboard
          ? null
          : _Tabs(
              api: widget.api,
              photo: photo,
              index: tab,
              onSelect: select,
              onCreate: create,
            ),
    );
    return MembershipPromptHost(
      session: widget.api.session,
      onViewPlans: () => openPage(BillingPage(widget.api.session)),
      child: page,
    );
  }
}

class _Tabs extends StatelessWidget {
  final Social api;
  final ProfilePhoto photo;
  const _Tabs({
    required this.api,
    required this.photo,
    required this.index,
    required this.onSelect,
    required this.onCreate,
  });
  final int index;
  final ValueChanged<int> onSelect;
  final VoidCallback onCreate;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final duration = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : HbnTheme.step;
    final compact = MediaQuery.sizeOf(context).width < 370;
    final largeText = MediaQuery.textScalerOf(context).scale(12) > 17;
    Widget link(int i, IconData icon, IconData selectedIcon, String label) {
      final active = i == index;
      final color = active ? colors.primary : colors.onSurfaceVariant;
      return Expanded(
        child: Semantics(
          selected: active,
          child: TextButton(
            onPressed: () {
              if (i != index) HapticFeedback.selectionClick();
              onSelect(i);
            },
            style: TextButton.styleFrom(
              foregroundColor: color,
              padding: const EdgeInsets.symmetric(vertical: 6),
              minimumSize: const Size(48, 52),
              shape: const StadiumBorder(),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Semantics(
                  label: largeText ? label : null,
                  child: TweenAnimationBuilder<double>(
                    tween: Tween(end: active ? 1.0 : 0.0),
                    duration: duration,
                    curve: Curves.easeOutBack,
                    builder: (_, v, child) =>
                        Transform.scale(scale: 1 + v * .1, child: child),
                    child: i == 3
                        ? MemberPicture(
                            api: api,
                            userId: api.me,
                            size: 24,
                            photo: photo,
                            active: active,
                          )
                        : Icon(
                            active ? selectedIcon : icon,
                            size: 22,
                            color: color,
                          ),
                  ),
                ),
                if (!largeText) ...[
                  const SizedBox(height: 3),
                  Text(
                    label,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: compact ? 10 : 11,
                      fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                      letterSpacing: -.25,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      );
    }

    return SafeArea(
      top: false,
      minimum: EdgeInsets.fromLTRB(compact ? 8 : 16, 6, compact ? 8 : 16, 10),
      child: Align(
        heightFactor: 1,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 540),
          child: HbnGlassSurface(
            radius: 36,
            child: Padding(
              padding: const EdgeInsets.all(5),
              child: LayoutBuilder(
                builder: (context, box) {
                  final gap = compact ? 56.0 : 64.0;
                  final w = (box.maxWidth - gap) / 4;
                  return Stack(
                    children: [
                      Positioned.fill(
                        child: AnimatedAlign(
                          duration: duration,
                          curve: Curves.easeOutCubic,
                          alignment: Alignment(
                            -1 +
                                2 *
                                    (index * w + (index > 1 ? gap : 0)) /
                                    (box.maxWidth - w),
                            0,
                          ),
                          child: AnimatedContainer(
                            duration: duration,
                            width: w,
                            decoration: ShapeDecoration(
                              shape: const StadiumBorder(),
                              color: colors.primaryContainer.withValues(
                                alpha: .82,
                              ),
                            ),
                          ),
                        ),
                      ),
                      Row(
                        children: [
                          link(
                            0,
                            CupertinoIcons.square_grid_2x2,
                            CupertinoIcons.square_grid_2x2_fill,
                            'Dashboard',
                          ),
                          link(
                            1,
                            CupertinoIcons.house,
                            CupertinoIcons.house_fill,
                            'Feed',
                          ),
                          Padding(
                            padding: EdgeInsets.symmetric(
                              horizontal: compact ? 4 : 8,
                            ),
                            child: IconButton.filled(
                              tooltip: 'New post',
                              style: IconButton.styleFrom(
                                backgroundColor: colors.primary,
                                foregroundColor: colors.onPrimary,
                                minimumSize: const Size.square(48),
                              ),
                              onPressed: onCreate,
                              icon: const Icon(CupertinoIcons.plus, size: 26),
                            ),
                          ),
                          link(
                            2,
                            CupertinoIcons.chat_bubble_2,
                            CupertinoIcons.chat_bubble_2_fill,
                            'Chats',
                          ),
                          link(
                            3,
                            CupertinoIcons.person,
                            CupertinoIcons.person_fill,
                            'Profile',
                          ),
                        ],
                      ),
                    ],
                  );
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}
