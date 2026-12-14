import 'package:flutter/material.dart';

const saffron = Color(0xffc44609);

class Member {
  final String name, business, city, trade;
  final Color color;
  const Member(this.name, this.business, this.city, this.trade, this.color);
}

const me = Member('You', 'Your business', 'India', 'Preview', saffron);
const members = [
  Member('Ira', 'Gulabi Studio', 'Jaipur', 'Design', Color(0xffa34333)),
  Member('Dev', 'Malabar Roasters', 'Kochi', 'Coffee', Color(0xff12594e)),
  Member('Tara', 'Indigo Loom', 'Surat', 'Textiles', Color(0xff424987)),
  Member('Om', 'Clay House', 'Pune', 'Ceramics', Color(0xff894521)),
  Member('Asha', 'Neem Works', 'Delhi', 'Furniture', Color(0xff53652f)),
];

class Post {
  final Member author;
  final String body;
  final String? title;
  bool liked = false, saved = false;
  final comments = <String>[];
  Post(this.author, this.body, {this.title});
}

class Network extends ChangeNotifier {
  final posts = [
    Post(
      members[0],
      'Our Jaipur print collection is ready. We would love to meet independent retailers looking for small batches.',
      title: 'Pink City',
    ),
    Post(
      members[1],
      'Looking for cafés to host our next tasting in Kochi. Which neighbourhood should we visit?',
      title: 'Coffee Club',
    ),
    Post(
      members[2],
      'We have room for two more makers at our weaving workshop this weekend.',
      title: 'Indigo',
    ),
  ];
  void publish(String text) {
    posts.insert(0, Post(me, text.trim()));
    notifyListeners();
  }

  void like(Post p) {
    p.liked = !p.liked;
    notifyListeners();
  }

  void save(Post p) {
    p.saved = !p.saved;
    notifyListeners();
  }

  void reply(Post p, String text) {
    p.comments.add(text.trim());
    notifyListeners();
  }
}

class Avatar extends StatelessWidget {
  final Member member;
  const Avatar(this.member, {super.key});
  @override
  Widget build(BuildContext context) => CircleAvatar(
    backgroundColor: Colors.white,
    radius: 24,
    child: CircleAvatar(
      radius: 21,
      backgroundColor: member.color,
      child: Text(
        member.name[0],
        style: const TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.bold,
        ),
      ),
    ),
  );
}
