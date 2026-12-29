import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

abstract final class HbnTheme {
  static const press = Duration(milliseconds: 140);
  static const step = Duration(milliseconds: 260);
  static const slide = Duration(milliseconds: 340);
  static const artworkRadius = 24.0;
  static const radiusSmall = 14.0;
  static const radiusCard = 24.0;
  static const radiusSheet = 30.0;
  static const space4 = 4.0;
  static const space8 = 8.0;
  static const space12 = 12.0;
  static const space16 = 16.0;
  static const space24 = 24.0;
  static const space32 = 32.0;

  static double gutter(double width) => width < 360
      ? 16
      : width < 400
      ? 20
      : 24;

  static final light = _build(
    const ColorScheme.light(
      primary: Color(0xff1557b0),
      onPrimary: Colors.white,
      primaryContainer: Color(0xffdcecff),
      onPrimaryContainer: Color(0xff123b75),
      secondary: Color(0xff346da9),
      onSecondary: Colors.white,
      secondaryContainer: Color(0xffe5f0ff),
      onSecondaryContainer: Color(0xff193f6c),
      surface: Colors.white,
      surfaceContainer: Color(0xffeaf2fc),
      onSurface: Color(0xff102239),
      onSurfaceVariant: Color(0xff4b6078),
      outline: Color(0xff687e99),
      error: Color(0xffb42318),
      tertiary: Color(0xff176b77),
    ),
    const Color(0xfff5f9ff),
  );

  static final dark = _build(
    const ColorScheme.dark(
      primary: Color(0xff82b7ff),
      onPrimary: Color(0xff0b2444),
      primaryContainer: Color(0xff1b3d68),
      onPrimaryContainer: Color(0xffdcecff),
      secondary: Color(0xffadcfff),
      onSecondary: Color(0xff102a4e),
      secondaryContainer: Color(0xff27405f),
      onSecondaryContainer: Color(0xffe3efff),
      surface: Color(0xff162438),
      surfaceContainer: Color(0xff20334e),
      onSurface: Color(0xfff4f8ff),
      onSurfaceVariant: Color(0xffb9c9dc),
      outline: Color(0xff94abc5),
      error: Color(0xffffb4ab),
      tertiary: Color(0xff84d3df),
    ),
    const Color(0xff0d1728),
  );

  static ThemeData _build(ColorScheme colors, Color canvas) {
    final base = ThemeData(
      useMaterial3: true,
      colorScheme: colors,
      scaffoldBackgroundColor: canvas,
    );
    final text = base.textTheme.apply(
      bodyColor: colors.onSurface,
      displayColor: colors.onSurface,
    );
    final action = text.labelLarge!.copyWith(
      fontSize: 16,
      fontWeight: FontWeight.w600,
      height: 1.25,
    );
    const shape = StadiumBorder();
    OutlineInputBorder border(Color color, [double width = 1]) =>
        OutlineInputBorder(
          borderRadius: BorderRadius.circular(radiusSmall),
          borderSide: BorderSide(color: color, width: width),
        );
    // Build only the pressed layer so focus, hit testing and semantics stay native.
    Widget feedback(
      BuildContext context,
      Set<WidgetState> states,
      Widget? child,
    ) {
      if (MediaQuery.disableAnimationsOf(context)) return child!;
      final pressed = states.contains(WidgetState.pressed);
      return AnimatedScale(
        scale: pressed ? .94 : 1,
        duration: Duration(milliseconds: pressed ? 85 : 210),
        curve: pressed ? Curves.easeOut : Curves.easeOutBack,
        child: child,
      );
    }

    return base.copyWith(
      splashFactory: NoSplash.splashFactory,
      canvasColor: canvas,
      dividerColor: colors.outline.withValues(alpha: .2),
      cardTheme: CardThemeData(
        color: colors.surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusCard),
          side: BorderSide(color: colors.outline.withValues(alpha: .18)),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: colors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusSheet),
        ),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: colors.surface,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(
            top: Radius.circular(radiusSheet),
          ),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: colors.onSurface,
        contentTextStyle: text.bodyMedium?.copyWith(color: colors.surface),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusSmall),
        ),
      ),
      dividerTheme: DividerThemeData(
        color: colors.outline.withValues(alpha: .2),
        thickness: .65,
      ),
      appBarTheme: AppBarThemeData(
        centerTitle: true,
        elevation: 0,
        scrolledUnderElevation: 0,
        backgroundColor: canvas,
        foregroundColor: colors.onSurface,
        titleTextStyle: text.titleMedium!.copyWith(
          fontSize: 17,
          fontWeight: FontWeight.w700,
          letterSpacing: -.35,
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(
          minimumSize: const Size.square(48),
          splashFactory: NoSplash.splashFactory,
        ).copyWith(foregroundBuilder: feedback),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: colors.surface,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 14,
          vertical: 16,
        ),
        hintStyle: text.bodyLarge!.copyWith(color: colors.onSurfaceVariant),
        errorStyle: text.bodyMedium!.copyWith(color: colors.error),
        border: border(colors.outline),
        enabledBorder: border(colors.outline),
        disabledBorder: border(colors.outline),
        focusedBorder: border(colors.primary, 2),
        errorBorder: border(colors.error),
        focusedErrorBorder: border(colors.error, 2),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(48, 56),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          side: BorderSide(color: colors.primary),
          shape: shape,
          textStyle: action,
          animationDuration: press,
          foregroundBuilder: feedback,
        ),
      ),
      textTheme: text.copyWith(
        headlineLarge: text.headlineLarge!.copyWith(
          fontSize: 34,
          height: 1.1,
          fontWeight: FontWeight.w800,
          letterSpacing: -1.25,
        ),
        headlineMedium: text.headlineMedium!.copyWith(
          fontSize: 28,
          height: 1.16,
          fontWeight: FontWeight.w700,
          letterSpacing: -.8,
        ),
        titleLarge: text.titleLarge!.copyWith(
          fontSize: 21,
          height: 1.24,
          fontWeight: FontWeight.w700,
          letterSpacing: -.55,
        ),
        titleMedium: text.titleMedium!.copyWith(
          fontSize: 17,
          height: 1.3,
          fontWeight: FontWeight.w700,
          letterSpacing: -.25,
        ),
        bodyLarge: text.bodyLarge!.copyWith(
          fontSize: 16,
          height: 1.5,
          letterSpacing: 0,
          color: colors.onSurfaceVariant,
        ),
        labelLarge: text.labelLarge!.copyWith(
          fontSize: 14,
          height: 1.25,
          fontWeight: FontWeight.w700,
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 56),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          textStyle: action,
          shape: shape,
          animationDuration: press,
          foregroundBuilder: feedback,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 10),
          textStyle: action,
          shape: shape,
          animationDuration: press,
          foregroundBuilder: feedback,
        ),
      ),
    );
  }
}

class HbnPrimaryButton extends StatelessWidget {
  const HbnPrimaryButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.busy = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final bool busy;

  @override
  Widget build(BuildContext context) {
    final reduced = MediaQuery.disableAnimationsOf(context);
    return FilledButton(
      onPressed: busy ? null : onPressed,
      style: reduced
          ? FilledButton.styleFrom(animationDuration: Duration.zero)
          : null,
      child: Row(
        children: [
          const SizedBox(width: 28),
          Expanded(
            child: Semantics(
              liveRegion: busy,
              child: Text(
                busy ? 'Please wait' : label,
                textAlign: TextAlign.center,
              ),
            ),
          ),
          const SizedBox(width: 8),
          if (busy && !reduced)
            const SizedBox.square(
              dimension: 20,
              child: CircularProgressIndicator(strokeWidth: 2),
            )
          else
            Icon(
              busy ? CupertinoIcons.hourglass : CupertinoIcons.arrow_right,
              size: 20,
            ),
        ],
      ),
    );
  }
}

/// Keeps the supplied brand artwork intact while giving it a quiet entrance.
class HbnBrandMark extends StatelessWidget {
  const HbnBrandMark({super.key, required this.size, this.entrance = true});

  final double size;
  final bool entrance;

  @override
  Widget build(BuildContext context) {
    final reduced = !entrance || MediaQuery.disableAnimationsOf(context);
    final primary = Theme.of(context).colorScheme.primary;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: reduced ? 1 : 0, end: 1),
      duration: reduced ? Duration.zero : const Duration(milliseconds: 620),
      curve: Curves.easeOutCubic,
      builder: (context, progress, child) => Opacity(
        opacity: progress,
        child: Transform.scale(scale: .88 + progress * .12, child: child),
      ),
      child: Container(
        width: size,
        height: size,
        padding: EdgeInsets.all(size < 60 ? 2 : 4),
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: primary.withValues(alpha: .42), width: 1.5),
        ),
        child: ClipOval(
          child: Image.asset(
            'assets/hbn.jpg',
            fit: BoxFit.cover,
            excludeFromSemantics: true,
          ),
        ),
      ),
    );
  }
}
