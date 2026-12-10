import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../domain/models/audio_track.dart';
import '../../logic/providers/music_providers.dart';
import '../widgets/mini_player.dart';
import 'collection_detail_screen.dart';

enum _HomeFilter { all, recentlyPlayed, recentlyAdded, albums, genres }

class HomeScreen extends ConsumerStatefulWidget {
  final void Function(int tabIndex, {bool favoritesOnly}) onSwitchTab;

  const HomeScreen({super.key, required this.onSwitchTab});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  _HomeFilter _filter = _HomeFilter.all;

  Future<void> _promptEditProfileName() async {
    final current = ref.read(profileNameProvider);
    final ctrl = TextEditingController(text: current);
    final next = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Listener Profile Name'),
        content: TextField(
          controller: ctrl,
          decoration: const InputDecoration(hintText: 'Enter your profile name'),
          autofocus: true,
        ),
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
  }

  void _openDetail(CollectionDetailType type, String title) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => CollectionDetailScreen(type: type, title: title),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final tracksAsync = ref.watch(tracksProvider);
    final playlists = ref.watch(playlistsProvider);
    final profileName = ref.watch(profileNameProvider);
    final accent = ref.watch(accentThemeProvider);
    final handler = ref.watch(audioHandlerProvider);

    final primary = FalizColors.primaryFor(accent);
    final secondary = FalizColors.secondaryFor(accent);

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: SafeArea(
        child: tracksAsync.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (err, _) => Center(child: Text('Failed to load library: $err')),
          data: (tracks) {
            final recentPlayed = tracks.where((t) => t.lastPlayedAtMs != null).toList()
              ..sort((a, b) => (b.lastPlayedAtMs ?? 0).compareTo(a.lastPlayedAtMs ?? 0));

            final recentAdded = List<AudioTrack>.from(tracks)
              ..sort((a, b) => b.addedAtMs.compareTo(a.addedAtMs));

            final albumsMap = <String, List<AudioTrack>>{};
            final genresMap = <String, List<AudioTrack>>{};
            final artistsMap = <String, List<AudioTrack>>{};
            for (final t in tracks) {
              albumsMap.putIfAbsent(t.album, () => []).add(t);
              genresMap.putIfAbsent(t.genre.isEmpty ? 'Unknown Genre' : t.genre, () => []).add(t);
              artistsMap.putIfAbsent(t.artist, () => []).add(t);
            }

            final favorites = tracks.where((t) => t.isFavorite).toList();
            final featuredTrack = recentPlayed.firstOrNull ?? recentAdded.firstOrNull;

            return ListView(
              padding: const EdgeInsets.fromLTRB(18, 12, 18, 140),
              children: [
                // Top Bar: Avatar + FALIZ MUSIC identity + Search & Favorites circles
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    GestureDetector(
                      onTap: _promptEditProfileName,
                      child: Row(
                        children: [
                          Container(
                            width: 44,
                            height: 44,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: LinearGradient(colors: [primary, secondary]),
                              border: Border.all(color: Colors.white.withValues(alpha: 0.32)),
                              boxShadow: [
                                BoxShadow(
                                  color: primary.withValues(alpha: 0.4),
                                  blurRadius: 14,
                                ),
                              ],
                            ),
                            child: Center(
                              child: Text(
                                profileName.isNotEmpty ? profileName[0].toUpperCase() : 'L',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                  fontSize: 17,
                                  color: Colors.white,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'FALIZ MUSIC',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: 1.1,
                                  color: FalizColors.textLavender,
                                ),
                              ),
                              Text(
                                '${tracks.length} local tracks',
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: FalizColors.textSecondary,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    Row(
                      children: [
                        GlassCircleButton(
                          icon: Icons.search_rounded,
                          onPressed: () => widget.onSwitchTab(1),
                        ),
                        const SizedBox(width: 10),
                        GlassCircleButton(
                          icon: Icons.favorite_border_rounded,
                          onPressed: () => widget.onSwitchTab(1, favoritesOnly: true),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 18),

                // Personalized Greeting
                GestureDetector(
                  onTap: _promptEditProfileName,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              'Hello, $profileName!',
                              style: const TextStyle(
                                fontSize: 28,
                                fontWeight: FontWeight.w700,
                                color: Colors.white,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          const Icon(Icons.edit_rounded, size: 17, color: FalizColors.textLavender),
                        ],
                      ),
                      const SizedBox(height: 2),
                      const Text(
                        'Enjoy your favorite music',
                        style: TextStyle(
                          fontSize: 14,
                          color: FalizColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),

                // Real Offline Category Filter Pills
                SizedBox(
                  height: 38,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      (_HomeFilter.all, 'All'),
                      (_HomeFilter.recentlyPlayed, 'Recently Played'),
                      (_HomeFilter.recentlyAdded, 'Recently Added'),
                      (_HomeFilter.albums, 'Albums'),
                      (_HomeFilter.genres, 'Genres'),
                    ].map((entry) {
                      final active = _filter == entry.$1;
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: GestureDetector(
                          onTap: () => setState(() => _filter = entry.$1),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 180),
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                            decoration: BoxDecoration(
                              gradient: active ? LinearGradient(colors: [primary, secondary]) : null,
                              color: active ? null : Colors.white.withValues(alpha: 0.09),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                color: active
                                    ? Colors.transparent
                                    : Colors.white.withValues(alpha: 0.22),
                              ),
                              boxShadow: active
                                  ? [
                                      BoxShadow(
                                        color: primary.withValues(alpha: 0.42),
                                        blurRadius: 12,
                                      ),
                                    ]
                                  : null,
                            ),
                            child: Text(
                              entry.$2,
                              style: const TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 18),

                // Featured Hero Card
                if (tracks.isEmpty)
                  LiquidGlassCard(
                    child: Column(
                      children: [
                        const Icon(Icons.library_music_rounded, size: 42, color: Colors.white),
                        const SizedBox(height: 10),
                        const Text(
                          'Import Local Music',
                          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Scan device storage or select a music folder to fill your offline library.',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 13, color: FalizColors.textSecondary),
                        ),
                        const SizedBox(height: 14),
                        FalizGlowButton(
                          onPressed: () => ref.read(tracksProvider.notifier).rescanDevice(),
                          child: const Text('Scan Local Audio'),
                        ),
                      ],
                    ),
                  )
                else ...[
                  _FeaturedHeroCard(
                    track: featuredTrack,
                    primary: primary,
                    secondary: secondary,
                    onPlay: () {
                      final queue = recentPlayed.isNotEmpty ? recentPlayed : tracks;
                      handler.playQueue(queue, 0);
                    },
                    onRescan: () => ref.read(tracksProvider.notifier).rescanDevice(),
                  ),
                  const SizedBox(height: 20),

                  // Recently Played horizontal cards
                  if ((_filter == _HomeFilter.all || _filter == _HomeFilter.recentlyPlayed) &&
                      recentPlayed.isNotEmpty) ...[
                    _SectionHeader(
                      title: 'Recently Played',
                      onSeeAll: () => widget.onSwitchTab(1),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 160,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: recentPlayed.length.clamp(0, 12),
                        separatorBuilder: (_, __) => const SizedBox(width: 12),
                        itemBuilder: (_, idx) {
                          final t = recentPlayed[idx];
                          return _SquareMediaCard(
                            title: t.title,
                            subtitle: t.artist,
                            artworkPath: t.artworkPath,
                            onTap: () => handler.playQueue(recentPlayed, idx),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],

                  // Recently Added horizontal cards
                  if ((_filter == _HomeFilter.all || _filter == _HomeFilter.recentlyAdded) &&
                      recentAdded.isNotEmpty) ...[
                    _SectionHeader(
                      title: 'Recently Added',
                      onSeeAll: () => widget.onSwitchTab(1),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 160,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: recentAdded.length.clamp(0, 12),
                        separatorBuilder: (_, __) => const SizedBox(width: 12),
                        itemBuilder: (_, idx) {
                          final t = recentAdded[idx];
                          return _SquareMediaCard(
                            title: t.title,
                            subtitle: t.album,
                            artworkPath: t.artworkPath,
                            onTap: () => handler.playQueue(recentAdded, idx),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],

                  // Favorite Collections (Liked Songs + Custom Playlists)
                  if (_filter == _HomeFilter.all && (favorites.isNotEmpty || playlists.isNotEmpty)) ...[
                    _SectionHeader(
                      title: 'Favorite Collections',
                      onSeeAll: () => widget.onSwitchTab(2),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 92,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        children: [
                          if (favorites.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.only(right: 12),
                              child: SizedBox(
                                width: 196,
                                child: LiquidGlassCard(
                                  borderRadius: 18,
                                  padding: const EdgeInsets.all(12),
                                  gradient: LinearGradient(
                                    colors: [
                                      FalizColors.magentaAccent.withValues(alpha: 0.35),
                                      primary.withValues(alpha: 0.28),
                                    ],
                                  ),
                                  onTap: () => handler.playQueue(favorites, 0),
                                  child: Row(
                                    children: [
                                      const CircleAvatar(
                                        backgroundColor: Colors.white24,
                                        child: Icon(Icons.favorite_rounded, color: Colors.white),
                                      ),
                                      const SizedBox(width: 10),
                                      Expanded(
                                        child: Column(
                                          mainAxisAlignment: MainAxisAlignment.center,
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            const Text(
                                              'Liked Songs',
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: TextStyle(fontWeight: FontWeight.w700),
                                            ),
                                            Text(
                                              '${favorites.length} tracks',
                                              style: const TextStyle(
                                                fontSize: 12,
                                                color: FalizColors.textSecondary,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ),
                          ...playlists.map((pl) {
                            final resolved = pl.trackIds
                                .map((id) => tracks.where((t) => t.id == id).firstOrNull)
                                .whereType<AudioTrack>()
                                .toList();
                            return Padding(
                              padding: const EdgeInsets.only(right: 12),
                              child: SizedBox(
                                width: 196,
                                child: LiquidGlassCard(
                                  borderRadius: 18,
                                  padding: const EdgeInsets.all(12),
                                  onTap: () {
                                    if (resolved.isNotEmpty) {
                                      ref.read(playlistsProvider.notifier).markPlayed(pl);
                                      handler.playQueue(resolved, 0);
                                    } else {
                                      widget.onSwitchTab(2);
                                    }
                                  },
                                  child: Row(
                                    children: [
                                      TrackArtworkWidget(
                                        artworkPath: pl.coverImagePath ?? resolved.firstOrNull?.artworkPath,
                                        size: 46,
                                        radius: 12,
                                      ),
                                      const SizedBox(width: 10),
                                      Expanded(
                                        child: Column(
                                          mainAxisAlignment: MainAxisAlignment.center,
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              pl.name,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: const TextStyle(fontWeight: FontWeight.w700),
                                            ),
                                            Text(
                                              '${resolved.length} tracks',
                                              style: const TextStyle(
                                                fontSize: 12,
                                                color: FalizColors.textSecondary,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            );
                          }),
                        ],
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],

                  // Albums Grid/Row
                  if ((_filter == _HomeFilter.all || _filter == _HomeFilter.albums) &&
                      albumsMap.isNotEmpty) ...[
                    _SectionHeader(
                      title: 'Albums',
                      onSeeAll: () => widget.onSwitchTab(1),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 160,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: albumsMap.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 12),
                        itemBuilder: (_, idx) {
                          final entry = albumsMap.entries.elementAt(idx);
                          return _SquareMediaCard(
                            title: entry.key,
                            subtitle: '${entry.value.length} songs · ${entry.value.first.artist}',
                            artworkPath: entry.value.first.artworkPath,
                            onTap: () => _openDetail(CollectionDetailType.album, entry.key),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],

                  // Genres Cards
                  if ((_filter == _HomeFilter.all || _filter == _HomeFilter.genres) &&
                      genresMap.isNotEmpty) ...[
                    _SectionHeader(
                      title: 'Genres',
                      onSeeAll: () => widget.onSwitchTab(1),
                    ),
                    const SizedBox(height: 10),
                    GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 2,
                        crossAxisSpacing: 12,
                        mainAxisSpacing: 12,
                        childAspectRatio: 2.1,
                      ),
                      itemCount: genresMap.length.clamp(0, 6),
                      itemBuilder: (_, idx) {
                        final entry = genresMap.entries.elementAt(idx);
                        return LiquidGlassCard(
                          borderRadius: 18,
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                          onTap: () => _openDetail(CollectionDetailType.genre, entry.key),
                          child: Row(
                            children: [
                              TrackArtworkWidget(
                                artworkPath: entry.value.first.artworkPath,
                                size: 42,
                                radius: 10,
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      entry.key,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                                    ),
                                    Text(
                                      '${entry.value.length} songs',
                                      style: const TextStyle(
                                        fontSize: 11,
                                        color: FalizColors.textSecondary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                    const SizedBox(height: 20),
                  ],

                  // Artists Horizontal Circular Cards
                  if (_filter == _HomeFilter.all && artistsMap.isNotEmpty) ...[
                    _SectionHeader(
                      title: 'Artists',
                      onSeeAll: () => widget.onSwitchTab(1),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 132,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: artistsMap.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 14),
                        itemBuilder: (_, idx) {
                          final entry = artistsMap.entries.elementAt(idx);
                          return GestureDetector(
                            onTap: () => _openDetail(CollectionDetailType.artist, entry.key),
                            child: SizedBox(
                              width: 90,
                              child: Column(
                                children: [
                                  TrackArtworkWidget(
                                    artworkPath: entry.value.first.artworkPath,
                                    size: 82,
                                    radius: 41,
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    entry.key,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  Text(
                                    '${entry.value.length} tracks',
                                    style: const TextStyle(
                                      fontSize: 10,
                                      color: FalizColors.textSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  ],
                ],
              ],
            );
          },
        ),
      ),
    );
  }
}

class _FeaturedHeroCard extends StatelessWidget {
  final AudioTrack? track;
  final Color primary;
  final Color secondary;
  final VoidCallback onPlay;
  final VoidCallback onRescan;

  const _FeaturedHeroCard({
    required this.track,
    required this.primary,
    required this.secondary,
    required this.onPlay,
    required this.onRescan,
  });

  @override
  Widget build(BuildContext context) {
    final hasArt = track?.artworkPath != null && File(track!.artworkPath!).existsSync();

    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: Container(
        height: 156,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              primary.withValues(alpha: 0.72),
              secondary.withValues(alpha: 0.48),
              const Color(0xFF151238),
            ],
          ),
          border: Border.all(color: Colors.white.withValues(alpha: 0.24)),
          borderRadius: BorderRadius.circular(24),
        ),
        child: Stack(
          children: [
            Positioned(
              right: -12,
              bottom: -12,
              top: -12,
              width: 158,
              child: Opacity(
                opacity: 0.82,
                child: hasArt
                    ? Image.file(File(track!.artworkPath!), fit: BoxFit.cover)
                    : Image.asset('assets/images/faliz_hero_backdrop.jpg', fit: BoxFit.cover),
              ),
            ),
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.centerLeft,
                    end: Alignment.centerRight,
                    colors: [
                      const Color(0xFF1A0B46).withValues(alpha: 0.92),
                      const Color(0xFF1A0B46).withValues(alpha: 0.52),
                      Colors.transparent,
                    ],
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(18),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Text(
                          'Feel the Music',
                          style: TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          track != null ? '${track!.title} · ${track!.artist}' : 'Play. Relax. Enjoy',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 13,
                            color: FalizColors.textLavender,
                          ),
                        ),
                        const SizedBox(height: 12),
                        GestureDetector(
                          onTap: onRescan,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: Colors.white.withValues(alpha: 0.24)),
                            ),
                            child: const Text(
                              'Rescan Device',
                              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  GestureDetector(
                    onTap: onPlay,
                    child: Container(
                      width: 54,
                      height: 54,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: LinearGradient(colors: [primary, secondary]),
                        boxShadow: [
                          BoxShadow(
                            color: primary.withValues(alpha: 0.55),
                            blurRadius: 18,
                          ),
                        ],
                      ),
                      child: const Icon(Icons.play_arrow_rounded, color: Colors.white, size: 30),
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

class _SectionHeader extends StatelessWidget {
  final String title;
  final VoidCallback onSeeAll;

  const _SectionHeader({required this.title, required this.onSeeAll});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          title,
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Colors.white),
        ),
        GestureDetector(
          onTap: onSeeAll,
          child: const Text(
            'See All >',
            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: FalizColors.textLavender),
          ),
        ),
      ],
    );
  }
}

class _SquareMediaCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final String? artworkPath;
  final VoidCallback onTap;

  const _SquareMediaCard({
    required this.title,
    required this.subtitle,
    required this.artworkPath,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: SizedBox(
        width: 118,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TrackArtworkWidget(artworkPath: artworkPath, size: 114, radius: 18),
            const SizedBox(height: 6),
            Text(
              title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
            ),
            Text(
              subtitle,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11, color: FalizColors.textSecondary),
            ),
          ],
        ),
      ),
    );
  }
}
