import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../core/theme/app_theme.dart';

const ink = Color(0xff271d19);
const spice = Color(0xffb93806);
const cream = Color(0xfffff9f1);

class MarketArt extends StatelessWidget {
  final int scene;
  const MarketArt(this.scene, {super.key});
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: ClipRRect(
      borderRadius: BorderRadius.circular(HbnTheme.artworkRadius),
      child: AspectRatio(
        aspectRatio: 360 / 258,
        child: CustomPaint(painter: _Market(scene)),
      ),
    ),
  );
}

class _Market extends CustomPainter {
  final int scene;
  const _Market(this.scene);
  @override
  bool shouldRepaint(_Market old) => old.scene != scene;
  @override
  void paint(Canvas c, Size size) {
    c.scale(size.width / 360, size.height / 258);
    const paper = Color(0xffffefce),
        dark = Color(0xff562419),
        gold = Color(0xffffb438),
        red = Color(0xffd94515),
        leaf = Color(0xff184b43);
    final accent = [red, leaf, const Color(0xff633254)][scene];
    final paint = Paint();
    void box(
      double x,
      double y,
      double w,
      double h,
      Color color, [
      double r = 0,
    ]) {
      c.drawRRect(
        RRect.fromRectAndRadius(Rect.fromLTWH(x, y, w, h), Radius.circular(r)),
        paint..color = color,
      );
    }

    void circle(double x, double y, double radius, Color color) =>
        c.drawCircle(Offset(x, y), radius, paint..color = color);
    void polygon(List<Offset> points, Color color) =>
        c.drawPath(Path()..addPolygon(points, true), paint..color = color);
    void spark(double x, double y, double r) {
      c.save();
      c.translate(x, y);
      for (int i = 0; i < 4; i++) {
        polygon([
          Offset(0, -r),
          Offset(r * .27, 0),
          Offset(-r * .27, 0),
        ], paper);
        c.rotate(math.pi / 2);
      }
      c.restore();
    }

    final sky = [
      const Color(0xffffd696),
      const Color(0xffa6d8c3),
      const Color(0xffedb6a5),
    ][scene];
    box(0, 0, 360, 258, sky);
    circle(180, 132, 108, paper.withValues(alpha: .45));
    circle(180, 132, 91, paper);
    circle(180, 132, 75, gold);
    for (final p in [
      const Offset(36, 50),
      const Offset(296, 29),
      const Offset(330, 77),
      const Offset(86, 26),
    ]) {
      spark(p.dx, p.dy, 9);
    }
    void arch(double x, double y, double w, double h, Color color) {
      circle(x + w / 2, y + w / 2, w / 2, color);
      box(x, y + w / 2, w, h - w / 2, color);
    }

    void tower(double x, double y, Color color) {
      box(x + 28, y - 20, 4, 22, color);
      circle(x + 30, y - 20, 4, color);
      arch(x, y, 60, 175, color);
      box(x - 5, y + 30, 70, 6, dark, 2);
      for (int i = 0; i < 3; i++) {
        arch(x + 7 + i * 17, y + 46, 12, 32, dark);
      }
      box(x - 4, y + 85, 68, 6, paper);
    }

    tower(-12, 120, red);
    tower(308, 97, accent);
    tower(54, 157, gold);
    tower(250, 145, red);
    box(0, 225, 360, 33, accent);
    box(0, 242, 360, 16, dark);
    if (scene == 0) {
      box(85, 98, 190, 135, dark, 6);
      box(91, 96, 178, 131, paper, 4);
      arch(114, 44, 132, 144, red);
      arch(124, 54, 112, 134, dark);
      for (int i = 0; i < 12; i++) {
        c.save();
        c.translate(180, 98);
        c.rotate(i * math.pi / 6);
        box(-4, -37, 8, 24, gold, 4);
        c.restore();
      }
      circle(180, 98, 10, paper);
      arch(153, 143, 54, 84, leaf);
      box(179, 169, 2, 58, dark);
      for (final x in [102.0, 215.0]) {
        arch(x, 149, 43, 57, accent);
        arch(x + 5, 154, 33, 47, dark);
        box(x + 19, 154, 4, 47, gold);
        box(x + 4, 174, 35, 4, gold);
        box(x - 3, 203, 49, 5, red, 2);
      }
      box(80, 116, 200, 21, dark, 8);
      for (int i = 0; i < 10; i++) {
        final x = 70.0 + i * 22;
        final shade = i.isEven ? red : paper;
        polygon([
          Offset(x, 122),
          Offset(x + 22, 122),
          Offset(92 + (i + 1) * 17.6, 91),
          Offset(92 + i * 17.6, 91),
        ], shade);
        circle(x + 11, 122, 11, shade);
      }
      box(89, 87, 182, 6, dark, 3);
      box(145, 227, 70, 6, gold, 2);
    } else if (scene == 1) {
      box(67, 54, 163, 96, accent, 29);
      polygon(const [
        Offset(95, 134),
        Offset(89, 174),
        Offset(136, 140),
      ], accent);
      for (int i = 0; i < 3; i++) {
        circle(112 + i * 35, 101, 9, paper);
      }
      box(162, 121, 128, 83, red, 24);
      polygon(const [
        Offset(226, 193),
        Offset(270, 220),
        Offset(264, 178),
      ], red);
      final heart = Path()
        ..moveTo(226, 184)
        ..cubicTo(172, 146, 218, 132, 226, 153)
        ..cubicTo(234, 132, 280, 146, 226, 184);
      c.drawPath(heart, paint..color = paper);
    } else {
      c.save();
      c.translate(177, 133);
      c.rotate(-.14);
      box(-83, -66, 166, 146, dark, 12);
      box(-77, -72, 154, 146, paper, 10);
      box(-57, -47, 58, 8, red, 4);
      for (int i = 0; i < 3; i++) {
        box(-57, -24 + i * 14, 90, 5, dark.withValues(alpha: .32), 3);
      }
      polygon(const [
        Offset(13, -72),
        Offset(56, -72),
        Offset(56, 21),
        Offset(34, 3),
        Offset(13, 21),
      ], accent);
      box(-56, 29, 56, 20, gold, 10);
      c.restore();
      spark(270, 60, 16);
    }
    for (final x in [45.0, 307.0]) {
      for (int i = -1; i <= 1; i++) {
        c.save();
        c.translate(x, 223);
        c.rotate(i * .65);
        box(-7, -51, 14, 52, i == 0 ? leaf : const Color(0xff38805a), 8);
        c.restore();
      }
      box(x - 16, 214, 32, 24, gold, 6);
      box(x - 19, 212, 38, 6, paper, 3);
    }
  }
}
