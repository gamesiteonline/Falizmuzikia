import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../data/database/music_database.dart';
import '../../domain/models/audio_track.dart';
import '../../logic/providers/music_providers.dart';
import 'equalizer_screen.dart';

class SettingsScreen extends ConsumerWidget {
  final VoidCallback? onBack;

  const SettingsScreen({super.key, this.onBack});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final accent = ref.watch(accentThemeProvider);
    final backdrop = ref.watch(backdropModeProvider);
    final glowEnabled = ref.watch(artworkGlowProvider);
    final profileName = ref.watch(profileNameProvider);
    final sleepRemaining = ref.watch(sleepTimerProvider);
    final tracks = ref.watch(tracksProvider).valueOrNull ?? [];

    final accentLabel = switch (accent) {
      FalizAccent.violet => 'Violet',
      FalizAccent.electricBlue => 'Electric Blue',
      FalizAccent.indigoPrism => 'Indigo Prism',
      FalizAccent.magentaPrism => 'Magenta Prism',
    };

    final backdropLabel = switch (backdrop) {
      FalizBackdropMode.purpleGradient => 'Purple Gradient',
      FalizBackdropMode.midnightNavy => 'Midnight Navy',
      FalizBackdropMode.obsidianGlass => 'Obsidian Glass',
    };

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(18, 12, 18, 140),
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                GlassCircleButton(
                  icon: Icons.chevron_left_rounded,
                  onPressed: onBack ?? () {},
                ),
                const Text(
                  'Settings',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                ),
                const SizedBox(width: 42),
              ],
            ),
            const SizedBox(height: 20),

            const Text(
              'Audio Settings',
              style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: FalizColors.textLavender),
            ),
            const SizedBox(height: 10),
            _SettingsRowCard(
              icon: Icons.equalizer_rounded,
              title: 'Equalizer',
              subtitle: 'Enhance your sound · 5-band EQ & Bass Boost',
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const EqualizerScreen()),
                );
              },
            ),
            const SizedBox(height: 10),
            _SettingsRowCard(
              icon: Icons.play_circle_outline_rounded,
              title: 'Playback Settings',
              subtitle: sleepRemaining != null
                  ? 'Sleep timer active · ${sleepRemaining.inMinutes}m left'
                  : 'Shuffle, Repeat, Speed, Crossfade & Sleep Timer',
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const _PlaybackSettingsSubPage()),
              ),
            ),

            const SizedBox(height: 22),
            const Text(
              'Library',
              style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: FalizColors.textLavender),
            ),
            const SizedBox(height: 10),
            _SettingsRowCard(
              icon: Icons.manage_search_rounded,
              title: 'Scan Music',
              subtitle: 'Find music on your device · ${tracks.length} indexed',
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const _ScanMusicSubPage()),
              ),
            ),
            const SizedBox(height: 10),
            _SettingsRowCard(
              icon: Icons.storage_rounded,
              title: 'Storage & Cache',
              subtitle: 'Manage storage, artwork cache & excluded folders',
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const _StorageSubPage()),
              ),
            ),

            const SizedBox(height: 22),
            const Text(
              'Appearance',
              style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: FalizColors.textLavender),
            ),
            const SizedBox(height: 10),
            _SettingsRowCard(
              icon: Icons.palette_rounded,
              title: 'Theme',
              subtitle: '$backdropLabel · $accentLabel · Glow ${glowEnabled ? "On" : "Off"} · $profileName',
              onTap: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const _AppearanceSubPage()),
              ),
            ),

            const SizedBox(height: 22),
            const Text(
              'About',
              style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: FalizColors.textLavender),
            ),
            const SizedBox(height: 10),
            const LiquidGlassCard(
              borderRadius: 20,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('About FALIZ MUSIC', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                  SizedBox(height: 6),
                  Text('Version 1.0.0 · 100% Offline Local Audio Player'),
                  Text('Developer: Fahad Mohamed · Company: GameSiteOnline'),
                  Text(
                    'Package: com.gamesiteonline.falizmusic',
                    style: TextStyle(fontSize: 12, color: FalizColors.textSecondary),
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

class _SettingsRowCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _SettingsRowCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final primary = Theme.of(context).colorScheme.primary;
    return LiquidGlassCard(
      borderRadius: 20,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      onTap: onTap,
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              color: primary.withValues(alpha: 0.22),
              border: Border.all(color: primary.withValues(alpha: 0.35)),
            ),
            child: Icon(icon, color: FalizColors.textLavender, size: 22),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
                const SizedBox(height: 2),
                Text(
                  subtitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 12, color: FalizColors.textSecondary),
                ),
              ],
            ),
          ),
          const Icon(Icons.chevron_right_rounded, color: FalizColors.textLavender),
        ],
      ),
    );
  }
}

class _PlaybackSettingsSubPage extends ConsumerStatefulWidget {
  const _PlaybackSettingsSubPage();

  @override
  ConsumerState<_PlaybackSettingsSubPage> createState() => _PlaybackSettingsSubPageState();
}

class _PlaybackSettingsSubPageState extends ConsumerState<_PlaybackSettingsSubPage> {
  double _speed = 1.0;
  int _crossfade = 0;
  bool _gapless = true;
  bool _defaultShuffle = false;
  RepeatMode _defaultRepeat = RepeatMode.off;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final prefs = ref.read(preferencesServiceProvider);
    final speed = await prefs.getPlaybackSpeed();
    final crossfade = await prefs.getCrossfadeSeconds();
    final gapless = await prefs.getGapless();
    final shuffle = await prefs.getDefaultShuffle();
    final repeat = await prefs.getDefaultRepeat();
    if (mounted) {
      setState(() {
        _speed = speed;
        _crossfade = crossfade;
        _gapless = gapless;
        _defaultShuffle = shuffle;
        _defaultRepeat = repeat;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final handler = ref.watch(audioHandlerProvider);
    final sleepRemaining = ref.watch(sleepTimerProvider);
    final prefs = ref.read(preferencesServiceProvider);

    return Scaffold(
      body: FalizAmbientBackground(
        mode: ref.watch(backdropModeProvider),
        accent: ref.watch(accentThemeProvider),
        child: SafeArea(
          child: ListView(
            padding: const EdgeInsets.all(18),
            children: [
              Row(
                children: [
                  GlassCircleButton(
                    icon: Icons.chevron_left_rounded,
                    onPressed: () => Navigator.pop(context),
                  ),
                  const SizedBox(width: 12),
                  const Text('Playback Settings', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 18),
              LiquidGlassCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Playback Speed: ${_speed.toStringAsFixed(2)}x'),
                    Slider(
                      value: _speed,
                      min: 0.5,
                      max: 2.0,
                      divisions: 6,
                      onChanged: (v) async {
                        setState(() => _speed = v);
                        await prefs.setPlaybackSpeed(v);
                        await handler.setSpeedValue(v);
                      },
                    ),
                    Text('Crossfade Duration: $_crossfade sec'),
                    Slider(
                      value: _crossfade.toDouble(),
                      min: 0,
                      max: 12,
                      divisions: 12,
                      onChanged: (v) async {
                        setState(() => _crossfade = v.round());
                        await prefs.setCrossfadeSeconds(_crossfade);
                      },
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Gapless Playback'),
                      value: _gapless,
                      onChanged: (v) async {
                        setState(() => _gapless = v);
                        await prefs.setGapless(v);
                      },
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Shuffle on Start'),
                      value: _defaultShuffle,
                      onChanged: (v) async {
                        setState(() => _defaultShuffle = v);
                        await prefs.setDefaultShuffle(v);
                        handler.setShuffleEnabled(v);
                      },
                    ),
                    const SizedBox(height: 8),
                    const Text('Default Repeat Mode'),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 8,
                      children: RepeatMode.values.map((m) {
                        return ChoiceChip(
                          label: Text(m.name.toUpperCase()),
                          selected: _defaultRepeat == m,
                          onSelected: (_) async {
                            setState(() => _defaultRepeat = m);
                            await prefs.setDefaultRepeat(m);
                            handler.setRepeatModeValue(m);
                          },
                        );
                      }).toList(),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              LiquidGlassCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Sleep Timer', style: TextStyle(fontWeight: FontWeight.w700)),
                        if (sleepRemaining != null)
                          Text(
                            '${sleepRemaining.inMinutes}:${(sleepRemaining.inSeconds % 60).toString().padLeft(2, '0')}',
                          ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      children: [15, 30, 45, 60].map((m) {
                        return OutlinedButton(
                          onPressed: () =>
                              ref.read(sleepTimerProvider.notifier).start(Duration(minutes: m)),
                          child: Text('$m min'),
                        );
                      }).toList(),
                    ),
                    if (sleepRemaining != null)
                      TextButton(
                        onPressed: () => ref.read(sleepTimerProvider.notifier).cancel(),
                        child: const Text('Cancel Sleep Timer'),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ScanMusicSubPage extends ConsumerWidget {
  const _ScanMusicSubPage();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tracks = ref.watch(tracksProvider).valueOrNull ?? [];
    return Scaffold(
      body: FalizAmbientBackground(
        mode: ref.watch(backdropModeProvider),
        accent: ref.watch(accentThemeProvider),
        child: SafeArea(
          child: ListView(
            padding: const EdgeInsets.all(18),
            children: [
              Row(
                children: [
                  GlassCircleButton(
                    icon: Icons.chevron_left_rounded,
                    onPressed: () => Navigator.pop(context),
                  ),
                  const SizedBox(width: 12),
                  const Text('Scan Music', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 18),
              LiquidGlassCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${tracks.length} local tracks indexed in SQLite'),
                    const SizedBox(height: 14),
                    FalizGlowButton(
                      onPressed: () => ref.read(tracksProvider.notifier).rescanDevice(),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.refresh_rounded),
                          SizedBox(width: 8),
                          Text('Rescan Device Audio'),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      onPressed: () async {
                        final folder = await ref.read(permissionServiceProvider).pickMusicDirectory();
                        if (folder != null) {
                          await ref.read(preferencesServiceProvider).addCustomFolder(folder);
                          await ref.read(tracksProvider.notifier).rescanDevice();
                        }
                      },
                      icon: const Icon(Icons.folder_open_rounded),
                      label: const Text('Add Folder via Storage Access Framework'),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StorageSubPage extends ConsumerWidget {
  const _StorageSubPage();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tracks = ref.watch(tracksProvider).valueOrNull ?? [];
    final totalBytes = tracks.fold<int>(0, (acc, t) => acc + t.fileSize);
    final mb = (totalBytes / (1024 * 1024)).toStringAsFixed(1);

    return Scaffold(
      body: FalizAmbientBackground(
        mode: ref.watch(backdropModeProvider),
        accent: ref.watch(accentThemeProvider),
        child: SafeArea(
          child: ListView(
            padding: const EdgeInsets.all(18),
            children: [
              Row(
                children: [
                  GlassCircleButton(
                    icon: Icons.chevron_left_rounded,
                    onPressed: () => Navigator.pop(context),
                  ),
                  const SizedBox(width: 12),
                  const Text('Storage & Cache', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 18),
              LiquidGlassCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Indexed audio footprint: $mb MB across ${tracks.length} tracks'),
                    const SizedBox(height: 14),
                    OutlinedButton.icon(
                      onPressed: () async {
                        await ref.read(libraryServiceProvider).clearArtworkCache();
                        await ref.read(tracksProvider.notifier).loadFromDb();
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Cleared cached album artwork')),
                          );
                        }
                      },
                      icon: const Icon(Icons.cleaning_services_rounded),
                      label: const Text('Clear Artwork Cache'),
                    ),
                    const SizedBox(height: 8),
                    OutlinedButton.icon(
                      onPressed: () async {
                        final excluded = await MusicDatabase.instance.getExcludedFolders();
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Excluded folders: ${excluded.length}')),
                          );
                        }
                      },
                      icon: const Icon(Icons.folder_off_rounded),
                      label: const Text('Check Excluded Folders'),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AppearanceSubPage extends ConsumerWidget {
  const _AppearanceSubPage();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final accent = ref.watch(accentThemeProvider);
    final backdrop = ref.watch(backdropModeProvider);
    final glowEnabled = ref.watch(artworkGlowProvider);
    final profileName = ref.watch(profileNameProvider);

    return Scaffold(
      body: FalizAmbientBackground(
        mode: backdrop,
        accent: accent,
        child: SafeArea(
          child: ListView(
            padding: const EdgeInsets.all(18),
            children: [
              Row(
                children: [
                  GlassCircleButton(
                    icon: Icons.chevron_left_rounded,
                    onPressed: () => Navigator.pop(context),
                  ),
                  const SizedBox(width: 12),
                  const Text('Appearance & Profile', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                ],
              ),
              const SizedBox(height: 18),
              LiquidGlassCard(
                onTap: () async {
                  final ctrl = TextEditingController(text: profileName);
                  final next = await showDialog<String>(
                    context: context,
                    builder: (ctx) => AlertDialog(
                      title: const Text('Listener Profile Name'),
                      content: TextField(controller: ctrl, autofocus: true),
                      actions: [
                        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
                        FilledButton(
                          onPressed: () => Navigator.pop(ctx, ctrl.text),
                          child: const Text('Save'),
                        ),
                      ],
                    ),
                  );
                  if (next != null) {
                    await ref.read(profileNameProvider.notifier).setName(next);
                  }
                },
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Listener Profile Name', style: TextStyle(fontWeight: FontWeight.w600)),
                        Text(
                          'Greeting: Hello, $profileName!',
                          style: const TextStyle(fontSize: 12, color: FalizColors.textSecondary),
                        ),
                      ],
                    ),
                    const Icon(Icons.edit_rounded),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              LiquidGlassCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Background Style', style: TextStyle(fontWeight: FontWeight.w600)),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      children: [
                        ChoiceChip(
                          label: const Text('Purple Gradient'),
                          selected: backdrop == FalizBackdropMode.purpleGradient,
                          onSelected: (_) => ref
                              .read(backdropModeProvider.notifier)
                              .setMode(FalizBackdropMode.purpleGradient),
                        ),
                        ChoiceChip(
                          label: const Text('Midnight Navy'),
                          selected: backdrop == FalizBackdropMode.midnightNavy,
                          onSelected: (_) => ref
                              .read(backdropModeProvider.notifier)
                              .setMode(FalizBackdropMode.midnightNavy),
                        ),
                        ChoiceChip(
                          label: const Text('Obsidian Glass'),
                          selected: backdrop == FalizBackdropMode.obsidianGlass,
                          onSelected: (_) => ref
                              .read(backdropModeProvider.notifier)
                              .setMode(FalizBackdropMode.obsidianGlass),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    const Text('Accent Glow', style: TextStyle(fontWeight: FontWeight.w600)),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      children: [
                        ChoiceChip(
                          label: const Text('Violet'),
                          selected: accent == FalizAccent.violet,
                          onSelected: (_) =>
                              ref.read(accentThemeProvider.notifier).setAccent(FalizAccent.violet),
                        ),
                        ChoiceChip(
                          label: const Text('Electric Blue'),
                          selected: accent == FalizAccent.electricBlue,
                          onSelected: (_) => ref
                              .read(accentThemeProvider.notifier)
                              .setAccent(FalizAccent.electricBlue),
                        ),
                        ChoiceChip(
                          label: const Text('Indigo Prism'),
                          selected: accent == FalizAccent.indigoPrism,
                          onSelected: (_) => ref
                              .read(accentThemeProvider.notifier)
                              .setAccent(FalizAccent.indigoPrism),
                        ),
                        ChoiceChip(
                          label: const Text('Magenta Prism'),
                          selected: accent == FalizAccent.magentaPrism,
                          onSelected: (_) => ref
                              .read(accentThemeProvider.notifier)
                              .setAccent(FalizAccent.magentaPrism),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Artwork Halo Glow'),
                      value: glowEnabled,
                      onChanged: (v) => ref.read(artworkGlowProvider.notifier).setEnabled(v),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
