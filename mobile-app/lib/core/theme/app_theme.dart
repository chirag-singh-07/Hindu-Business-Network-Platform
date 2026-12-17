import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

abstract final class HbnTheme {
  static const press = Duration(milliseconds: 150);
  static const step = Duration(milliseconds: 220);
  static const slide = Duration(milliseconds: 300);
  static const artworkRadius = 24.0;

  static double gutter(double width) => width < 360
      ? 16
      : width < 400
      ? 20
      : 24;

  static final light = _build(
    const ColorScheme.light(
      primary: Color(0xffc44609),
      onPrimary: Colors.white,
      primaryContainer: Color(0xffffe8d5),
      onPrimaryContainer: Color(0xff30190e),
      surface: Colors.white,
      onSurface: Color(0xff271d19),
      onSurfaceVariant: Color(0xff695d55),
      outline: Color(0xff917e72),
      error: Color(0xffad2016),
      tertiary: Color(0xff18614b),
    ),
    const Color(0xfffff9f1),
  );

  static final dark = _build(
    const ColorScheme.dark(
      primary: Color(0xffffab77),
      onPrimary: Color(0xff30190e),
      primaryContainer: Color(0xff482919),
      onPrimaryContainer: Color(0xffffab77),
      surface: Color(0xff2a211c),
      onSurface: Color(0xfffff5ec),
      onSurfaceVariant: Color(0xffcdbdb1),
      outline: Color(0xffa38f82),
      error: Color(0xffffaba0),
      tertiary: Color(0xff8ddfbd),
    ),
    const Color(0xff1c1613),
  );

  static ThemeData _build(ColorScheme colors, Color canvas) {
    final base = ThemeData(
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
          borderRadius: BorderRadius.circular(14),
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
      dividerColor: colors.outline.withValues(alpha: .2),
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
          fontSize: 32,
          height: 1.12,
          fontWeight: FontWeight.w700,
          letterSpacing: -1.1,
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
