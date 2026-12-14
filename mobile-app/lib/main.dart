import 'package:flutter/material.dart';
import 'network.dart';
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
      home: (email, logout) => Home(email: email, logout: logout),
    ),
  );
}

class Home extends StatefulWidget {
  final String email;
  final VoidCallback logout;
  const Home({super.key, required this.email, required this.logout});
  @override
  State<Home> createState() => _HomeState();
}

class _HomeState extends State<Home> {
  final model = Network();
  int tab = 0;
  @override
  void dispose() {
    model.dispose();
    super.dispose();
  }

  void select(int i) {
    FocusScope.of(context).unfocus();
    setState(() => tab = i);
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
                content: const Text(
                  'Preview feed with sample members. Your posts and reactions stay on this device and clear on restart.',
                ),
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
              builder: (_, _) => IndexedStack(
                index: tab,
                children: [
                  Feed(model, key: ValueKey(model.posts.length)),
                  const Directory(),
                  Feed(model, saved: true),
                  Feed(model, member: me),
                ],
              ),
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
                  onPressed: () async {
                    final text = await compose(context, 'New post', 'Post');
                    if (text != null && mounted) {
                      model.publish(text);
                      select(0);
                    }
                  },
                  child: const Icon(Icons.add),
                ),
              ),
              link(2, Icons.bookmark_outline, 'Saved'),
              link(3, Icons.person_outline, 'Profile'),
            ],
          ),
        ),
      ),
    );
  }
}
