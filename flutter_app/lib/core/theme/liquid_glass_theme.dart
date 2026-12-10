import 'dart:ui';
import 'package:flutter/material.dart';

enum FalizAccent { violet, electricBlue, indigoPrism, magentaPrism }

enum FalizBackdropMode { purpleGradient, midnightNavy, obsidianGlass }

class FalizColors {
  static const Color obsidian = Color(0xFF08091A);
  static const Color deepIndigo = Color(0xFF160C3D);
  static const Color royalViolet = Color(0xFF2A0A5E);
  static const Color midnightBlue = Color(0xFF081238);
  static const Color glassFill = Color(0x1EFFFFFF);
  static const Color glassBorder = Color(0x30FFFFFF);
  static const Color violet = Color(0xFFA855F7);
  static const Color electricBlue = Color(0xFF3B82F6);
  static const Color indigoPrism = Color(0xFF8B5CF6);
  static const Color magentaAccent = Color(0xFFEC4899);
  static const Color textPrimary = Color(0xFFFFFFFF);
  static const Color textLavender = Color(0xFFC4B5FD);
  static const Color textSecondary = Color(0xB3E2D9FF);

  static Color primaryFor(FalizAccent accent) {
    switch (accent) {
      case FalizAccent.violet:
        return violet;
      case FalizAccent.electricBlue:
        return electricBlue;
      case FalizAccent.indigoPrism:
        return indigoPrism;
      case FalizAccent.magentaPrism:
        return magentaAccent;
    }
  }

  static Color secondaryFor(FalizAccent accent) {
    switch (accent) {
      case FalizAccent.violet:
        return magentaAccent;
      case FalizAccent.electricBlue:
        return const Color(0xFF6366F1);
      case FalizAccent.indigoPrism:
        return electricBlue;
      case FalizAccent.magentaPrism:
        return violet;
    }
  }
}

class LiquidGlassTheme {
  static ThemeData build(FalizAccent accent) {
    final primary = FalizColors.primaryFor(accent);
    final secondary = FalizColors.secondaryFor(accent);
    final colorScheme = ColorScheme.dark(
      primary: primary,
      secondary: secondary,
      surface: FalizColors.deepIndigo,
      onPrimary: Colors.white,
      onSurface: FalizColors.textPrimary,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      scaffoldBackgroundColor: FalizColors.obsidian,
      colorScheme: colorScheme,
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        foregroundColor: FalizColors.textPrimary,
      ),
      sliderTheme: SliderThemeData(
        activeTrackColor: primary,
        inactiveTrackColor: Colors.white.withValues(alpha: 0.20),
        thumbColor: Colors.white,
        overlayColor: primary.withValues(alpha: 0.24),
        trackHeight: 3.5,
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: const Color(0xFF1A1142),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
          side: BorderSide(color: Colors.white.withValues(alpha: 0.16)),
        ),
      ),
    );
  }
}

class FalizAmbientBackground extends StatelessWidget {
  final Widget child;
  final FalizBackdropMode mode;
  final FalizAccent accent;

  const FalizAmbientBackground({
    super.key,
    required this.child,
    this.mode = FalizBackdropMode.purpleGradient,
    this.accent = FalizAccent.violet,
  });

  List<Color> _gradientColors() {
    switch (mode) {
      case FalizBackdropMode.purpleGradient:
        return const [
          Color(0xFF531894),
          Color(0xFF2A0A5E),
          Color(0xFF160C3D),
          Color(0xFF081238),
        ];
      case FalizBackdropMode.midnightNavy:
        return const [
          Color(0xFF24126B),
          Color(0xFF131347),
          Color(0xFF0B143D),
          Color(0xFF050A22),
        ];
      case FalizBackdropMode.obsidianGlass:
        return const [
          Color(0xFF251247),
          Color(0xFF120C29),
          Color(0xFF0B0A1A),
          Color(0xFF060712),
        ];
    }
  }

  @override
  Widget build(BuildContext context) {
    final primary = FalizColors.primaryFor(accent);
    final secondary = FalizColors.secondaryFor(accent);

    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: _gradientColors(),
          stops: const [0.0, 0.34, 0.68, 1.0],
        ),
      ),
      child: Stack(
        fit: StackFit.expand,
        children: [
          Positioned(
            top: -90,
            right: -60,
            child: IgnorePointer(
              child: Container(
                width: 260,
                height: 260,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      primary.withValues(alpha: 0.34),
                      primary.withValues(alpha: 0.0),
                    ],
                  ),
                ),
              ),
            ),
          ),
          Positioned(
            bottom: -100,
            left: -70,
            child: IgnorePointer(
              child: Container(
                width: 290,
                height: 290,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      secondary.withValues(alpha: 0.24),
                      secondary.withValues(alpha: 0.0),
                    ],
                  ),
                ),
              ),
            ),
          ),
          child,
        ],
      ),
    );
  }
}

class GlassCircleButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback onPressed;
  final Color? iconColor;
  final double size;
  final bool activeGlow;

  const GlassCircleButton({
    super.key,
    required this.icon,
    required this.onPressed,
    this.iconColor,
    this.size = 42,
    this.activeGlow = false,
  });

  @override
  Widget build(BuildContext context) {
    final primary = Theme.of(context).colorScheme.primary;
    return ClipOval(
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
        child: Material(
          color: activeGlow
              ? primary.withValues(alpha: 0.35)
              : Colors.white.withValues(alpha: 0.12),
          child: InkWell(
            onTap: onPressed,
            customBorder: const CircleBorder(),
            child: Container(
              width: size,
              height: size,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(
                  color: activeGlow
                      ? primary.withValues(alpha: 0.65)
                      : Colors.white.withValues(alpha: 0.22),
                ),
                boxShadow: activeGlow
                    ? [
                        BoxShadow(
                          color: primary.withValues(alpha: 0.45),
                          blurRadius: 14,
                        ),
                      ]
                    : null,
              ),
              child: Icon(icon, color: iconColor ?? Colors.white, size: size * 0.48),
            ),
          ),
        ),
      ),
    );
  }
}

class FalizGlowButton extends StatelessWidget {
  final VoidCallback? onPressed;
  final Widget child;
  final EdgeInsetsGeometry padding;
  final double borderRadius;

  const FalizGlowButton({
    super.key,
    required this.onPressed,
    required this.child,
    this.padding = const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
    this.borderRadius = 24,
  });

  @override
  Widget build(BuildContext context) {
    final primary = Theme.of(context).colorScheme.primary;
    final secondary = Theme.of(context).colorScheme.secondary;

    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(colors: [primary, secondary]),
        borderRadius: BorderRadius.circular(borderRadius),
        boxShadow: [
          BoxShadow(
            color: primary.withValues(alpha: 0.42),
            blurRadius: 18,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onPressed,
          borderRadius: BorderRadius.circular(borderRadius),
          child: Padding(
            padding: padding,
            child: DefaultTextStyle(
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.w600,
                fontSize: 14,
              ),
              child: IconTheme(
                data: const IconThemeData(color: Colors.white, size: 18),
                child: child,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class LiquidGlassCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final double borderRadius;
  final double blurSigma;
  final VoidCallback? onTap;
  final Gradient? gradient;
  final Color? borderColor;

  const LiquidGlassCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.borderRadius = 22,
    this.blurSigma = 20,
    this.onTap,
    this.gradient,
    this.borderColor,
  });

  @override
  Widget build(BuildContext context) {
    final content = ClipRRect(
      borderRadius: BorderRadius.circular(borderRadius),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: blurSigma, sigmaY: blurSigma),
        child: Container(
          padding: padding,
          decoration: BoxDecoration(
            color: gradient == null ? Colors.white.withValues(alpha: 0.09) : null,
            gradient: gradient,
            borderRadius: BorderRadius.circular(borderRadius),
            border: Border.all(
              color: borderColor ?? Colors.white.withValues(alpha: 0.18),
              width: 1,
            ),
          ),
          child: child,
        ),
      ),
    );

    if (onTap == null) return content;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(borderRadius),
        onTap: onTap,
        child: content,
      ),
    );
  }
}
