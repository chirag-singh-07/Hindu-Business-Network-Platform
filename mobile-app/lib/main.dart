import 'package:flutter/material.dart';
import 'dart:async';
import 'network.dart';
import 'feed/composer.dart';
import 'feed/social.dart';
import 'auth/gate.dart';
import 'feed/feed.dart';
import 'directory/directory.dart';

void main() => runApp(const HbnApp());

class HbnApp extends StatelessWidget {
  const HbnApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'HBN Members',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: saffron,
        primary: saffron,
        surface: Colors.white,
      ),
      scaffoldBackgroundColor: Colors.white,
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: const Color(0xfff7f5f2),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide.none,
        ),
      ),
    ),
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
  const Home({
    super.key,
    required this.api,
    required this.email,
    required this.logout,
  });
  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  late final model = Timeline(widget.api);
  final scroll = ScrollController();
  int tab = 0;
  late final Timer timer;
  @override
  void initState() {
    super.initState();
    model.load();
    scroll.addListener(() {
      if (tab == 0 &&
          scroll.hasClients &&
          scroll.position.extentAfter < 300 &&
          model.error == null) {
        model.load(more: true);
      }
    });
    timer = Timer.periodic(const Duration(minutes: 30), (_) {
      if (WidgetsBinding.instance.lifecycleState == AppLifecycleState.resumed &&
          ModalRoute.of(context)?.isCurrent == true &&
          tab == 0 &&
          scroll.hasClients &&
          scroll.offset < 20) {
        model.load();
      }
    });
  }

  @override
  void dispose() {
    timer.cancel();
    scroll.dispose();
    model.dispose();
    super.dispose();
  }

  void select(int i) {
    FocusScope.of(context).unfocus();
    if (scroll.hasClients) scroll.jumpTo(0);
    setState(() => tab = i);
  }

  Future<void> create() async {
    final result = await Navigator.push(
      context,
      MaterialPageRoute<Map<String, dynamic>>(
        builder: (_) => Composer(model.api),
      ),
    );
    if (result != null && mounted) {
      model.insert(result);
      select(0);
    }
  }

  @override
  Widget build(BuildContext context) {
    Widget link(int i, IconData icon, String label) => Expanded(
      child: TextButton(
        style: TextButton.styleFrom(
          padding: const EdgeInsets.symmetric(vertical: 8),
          foregroundColor: tab == i ? saffron : Colors.black54,
        ),
        onPressed: () => select(i),
        child: Semantics(
          selected: tab == i,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon),
              Text(label, style: const TextStyle(fontSize: 12)),
            ],
          ),
        ),
      ),
    );
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 16,
        title: Row(
          children: [
            ClipOval(
              child: Image.asset(
                'assets/hbn.jpg',
                width: 36,
                height: 36,
                fit: BoxFit.cover,
              ),
            ),
            const SizedBox(width: 8),
            const Text(
              'HBN',
              style: TextStyle(
                fontWeight: FontWeight.w900,
                letterSpacing: -1,
                fontSize: 26,
              ),
            ),
          ],
        ),
        actions: [
          TextButton.icon(
            onPressed: () => showDialog<void>(
              context: context,
              builder: (context) => AlertDialog(
                title: Text(widget.email),
                actions: [
                  TextButton(
                    onPressed: () {
                      Navigator.pop(context);
                      widget.logout();
                    },
                    child: const Text('Sign out'),
                  ),
                ],
                content: const Text('Signed in to Hindu Business Network.'),
              ),
            ),
            icon: const Icon(Icons.info_outline, size: 16),
            label: const Text('Account'),
          ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 620),
            child: ListenableBuilder(
              listenable: model,
              builder: (_, _) => tab == 1
                  ? Directory(model.api)
                  : Feed(model, tab, scroll, create),
            ),
          ),
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: DecoratedBox(
          decoration: const BoxDecoration(
            border: Border(top: BorderSide(color: Color(0xffeeeae7))),
          ),
          child: Row(
            children: [
              link(0, Icons.home_rounded, 'Home'),
              link(1, Icons.search, 'Find'),
              Transform.translate(
                offset: const Offset(0, -8),
                child: FloatingActionButton(
                  tooltip: 'New post',
                  shape: const CircleBorder(),
                  backgroundColor: saffron,
                  foregroundColor: Colors.white,
                  onPressed: create,
                  child: const Icon(Icons.add),
                ),
              ),
              link(2, Icons.bookmark_outline, 'Saved'),
              link(3, Icons.person_outline, 'My posts'),
            ],
          ),
        ),
      ),
    );
  }
}
