import 'dart:ui';
import 'package:audio_service/audio_service.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/theme/liquid_glass_theme.dart';
import 'logic/providers/music_providers.dart';
import 'presentation/screens/home_screen.dart';
import 'presentation/screens/library_screen.dart';
import 'presentation/screens/permission_onboarding_screen.dart';
import 'presentation/screens/playlists_screen.dart';
import 'presentation/screens/settings_screen.dart';
import 'presentation/widgets/mini_player.dart';
import 'services/audio/faliz_audio_handler.dart';
import 'services/storage/permission_storage_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final audioHandler = await AudioService.init(
    builder: () => FalizAudioHandler(),
    config: const AudioServiceConfig(
      androidNotificationChannelId: 'com.gamesiteonline.falizmusic.playback',
      androidNotificationChannelName: 'FALIZ MUSIC Playback',
      androidNotificationOngoing: true,
      androidStopForegroundOnPause: true,
    ),
  );

  runApp(
    ProviderScope(
      overrides: [
        audioHandlerProvider.overrideWithValue(audioHandler),
      ],
      child: const FalizMusicApp(),
    ),
  );
}

class FalizMusicApp extends ConsumerWidget {
  const FalizMusicApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final accent = ref.watch(accentThemeProvider);
    return MaterialApp(
      title: 'FALIZ MUSIC',
      debugShowCheckedModeBanner: false,
      theme: LiquidGlassTheme.build(accent),
      home: const _RootGate(),
    );
  }
}

class _RootGate extends ConsumerStatefulWidget {
  const _RootGate();

  @override
  ConsumerState<_RootGate> createState() => _RootGateState();
}

class _RootGateState extends ConsumerState<_RootGate> {
  bool _checked = false;
  bool _showOnboarding = false;

  @override
  void initState() {
    super.initState();
    _check();
  }

  Future<void> _check() async {
    final perm = await ref.read(permissionServiceProvider).checkAudioPermission();
    final done = await ref.read(preferencesServiceProvider).getOnboardingDone();
    if (mounted) {
      setState(() {
        _checked = true;
        _showOnboarding = perm != AudioPermissionState.granted && !done;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!_checked) {
      return const Scaffold(
        backgroundColor: FalizColors.obsidian,
        body: Center(child: CircularProgressIndicator()),
      );
    }
    if (_showOnboarding) {
      return PermissionOnboardingScreen(
        onGranted: () => setState(() => _showOnboarding = false),
      );
    }
    return const MainShell();
  }
}

class MainShell extends ConsumerStatefulWidget {
  const MainShell({super.key});

  @override
  ConsumerState<MainShell> createState() => _MainShellState();
}

class _MainShellState extends ConsumerState<MainShell> {
  int _index = 0;
  bool _libraryFavoritesOnly = false;

  @override
  Widget build(BuildContext context) {
    final accent = ref.watch(accentThemeProvider);
    final backdrop = ref.watch(backdropModeProvider);
    final primary = FalizColors.primaryFor(accent);
    final secondary = FalizColors.secondaryFor(accent);

    final screens = [
      HomeScreen(
        onSwitchTab: (i, {favoritesOnly = false}) => setState(() {
          _index = i;
          _libraryFavoritesOnly = favoritesOnly;
        }),
      ),
      LibraryScreen(
        initialFavoritesOnly: _libraryFavoritesOnly,
        onBack: () => setState(() => _index = 0),
      ),
      PlaylistsScreen(
        onBack: () => setState(() => _index = 0),
      ),
      SettingsScreen(
        onBack: () => setState(() => _index = 0),
      ),
    ];

    return Scaffold(
      body: FalizAmbientBackground(
        mode: backdrop,
        accent: accent,
        child: Stack(
          children: [
            IndexedStack(index: _index, children: screens),
            Positioned(
              left: 0,
              right: 0,
              bottom: 14,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const MiniPlayer(),
                  const SizedBox(height: 6),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 18),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(32),
                      child: BackdropFilter(
                        filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                          decoration: BoxDecoration(
                            color: const Color(0xA6140D33),
                            borderRadius: BorderRadius.circular(32),
                            border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
                          ),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.spaceAround,
                            children: [
                              _NavDestItem(
                                icon: Icons.home_rounded,
                                label: 'Home',
                                active: _index == 0,
                                primary: primary,
                                secondary: secondary,
                                onTap: () => setState(() => _index = 0),
                              ),
                              _NavDestItem(
                                icon: Icons.library_music_rounded,
                                label: 'Library',
                                active: _index == 1,
                                primary: primary,
                                secondary: secondary,
                                onTap: () => setState(() {
                                  _index = 1;
                                  _libraryFavoritesOnly = false;
                                }),
                              ),
                              _NavDestItem(
                                icon: Icons.queue_music_rounded,
                                label: 'Playlists',
                                active: _index == 2,
                                primary: primary,
                                secondary: secondary,
                                onTap: () => setState(() => _index = 2),
                              ),
                              _NavDestItem(
                                icon: Icons.settings_rounded,
                                label: 'Settings',
                                active: _index == 3,
                                primary: primary,
                                secondary: secondary,
                                onTap: () => setState(() => _index = 3),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _NavDestItem extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  final Color primary;
  final Color secondary;
  final VoidCallback onTap;

  const _NavDestItem({
    required this.icon,
    required this.label,
    required this.active,
    required this.primary,
    required this.secondary,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            width: 44,
            height: 36,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              gradient: active ? LinearGradient(colors: [primary, secondary]) : null,
              boxShadow: active
                  ? [
                      BoxShadow(
                        color: primary.withValues(alpha: 0.45),
                        blurRadius: 12,
                      ),
                    ]
                  : null,
            ),
            child: Icon(
              icon,
              color: active ? Colors.white : Colors.white.withValues(alpha: 0.68),
              size: 21,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: TextStyle(
              fontSize: 10,
              fontWeight: active ? FontWeight.w700 : FontWeight.w500,
              color: active ? Colors.white : FalizColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}
