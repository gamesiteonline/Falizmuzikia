import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../domain/models/audio_track.dart';
import '../../logic/providers/music_providers.dart';
import '../widgets/mini_player.dart';

class CollectionDetailScreen extends ConsumerWidget {
  final CollectionDetailType type;
  final String title;
  final String? subtitle;

  const CollectionDetailScreen({
    super.key,
    required this.type,
    required this.title,
    this.subtitle,
  });

  String _formatDuration(int ms) {
    final totalSec = ms ~/ 1000;
    final mins = totalSec ~/ 60;
    final secs = totalSec % 60;
    return '$mins:${secs.toString().padLeft(2, '0')}';
  }

  String _formatTotalDuration(int totalMs) {
    final mins = totalMs ~/ 60000;
    if (mins < 60) return '$mins min';
    final hrs = mins ~/ 60;
    final rem = mins % 60;
    return '${hrs}h ${rem}m';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final allTracks = ref.watch(tracksProvider).valueOrNull ?? [];
    final handler = ref.watch(audioHandlerProvider);
    final accent = ref.watch(accentThemeProvider);
    final backdrop = ref.watch(backdropModeProvider);
    final glowEnabled = ref.watch(artworkGlowProvider);

    final matchingTracks = allTracks.where((t) {
      switch (type) {
        case CollectionDetailType.album:
          return t.album == title;
        case CollectionDetailType.artist:
          return t.artist == title;
        case CollectionDetailType.genre:
          return t.genre == title;
        case CollectionDetailType.folder:
          return t.folderPath == title;
      }
    }).toList();

    if (type == CollectionDetailType.album) {
      matchingTracks.sort((a, b) => a.trackNumber.compareTo(b.trackNumber));
    }

    final heroTrack = matchingTracks.firstOrNull;
    final hasArt = heroTrack?.artworkPath != null && File(heroTrack!.artworkPath!).existsSync();
    final totalDurationMs = matchingTracks.fold<int>(0, (acc, t) => acc + t.durationMs);
    final formats = matchingTracks.map((t) => t.format.toUpperCase()).toSet().join(' · ');

    // Group albums if viewing an Artist
    final artistAlbums = <String, List<AudioTrack>>{};
    if (type == CollectionDetailType.artist) {
      for (final t in matchingTracks) {
        artistAlbums.putIfAbsent(t.album, () => []).add(t);
      }
    }

    final headerLabel = switch (type) {
      CollectionDetailType.artist => 'Artist',
      CollectionDetailType.album => 'Album',
      CollectionDetailType.genre => 'Genre',
      CollectionDetailType.folder => 'Folder',
    };

    return Scaffold(
      body: FalizAmbientBackground(
        mode: backdrop,
        accent: accent,
        child: SafeArea(
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 12, 18, 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    GlassCircleButton(
                      icon: Icons.chevron_left_rounded,
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                    Text(
                      headerLabel,
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w600,
                        color: Colors.white,
                      ),
                    ),
                    GlassCircleButton(
                      icon: Icons.shuffle_rounded,
                      onPressed: () {
                        if (matchingTracks.isEmpty) return;
                        final shuffled = List<AudioTrack>.from(matchingTracks)..shuffle();
                        handler.playQueue(shuffled, 0);
                      },
                    ),
                  ],
                ),
              ),
              Expanded(
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(18, 10, 18, 110),
                  children: [
                    Center(
                      child: Container(
                        width: 176,
                        height: 176,
                        decoration: BoxDecoration(
                          shape: type == CollectionDetailType.artist
                              ? BoxShape.circle
                              : BoxShape.rectangle,
                          borderRadius: type == CollectionDetailType.artist
                              ? null
                              : BorderRadius.circular(28),
                          border: Border.all(
                            color: Colors.white.withValues(alpha: 0.25),
                            width: 2,
                          ),
                          boxShadow: glowEnabled
                              ? [
                                  BoxShadow(
                                    color: FalizColors.primaryFor(accent).withValues(alpha: 0.45),
                                    blurRadius: 34,
                                    spreadRadius: 3,
                                  ),
                                ]
                              : null,
                        ),
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(
                            type == CollectionDetailType.artist ? 999 : 26,
                          ),
                          child: hasArt
                              ? Image.file(File(heroTrack!.artworkPath!), fit: BoxFit.cover)
                              : Image.asset('assets/images/faliz_default_cover.jpg', fit: BoxFit.cover),
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                    Text(
                      type == CollectionDetailType.folder
                          ? title.split('/').where((s) => s.isNotEmpty).lastOrNull ?? title
                          : title,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(height: 6),
                    if (type == CollectionDetailType.album && heroTrack != null)
                      GestureDetector(
                        onTap: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => CollectionDetailScreen(
                                type: CollectionDetailType.artist,
                                title: heroTrack.artist,
                              ),
                            ),
                          );
                        },
                        child: Text(
                          heroTrack.artist,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w500,
                            color: FalizColors.textLavender,
                          ),
                        ),
                      ),
                    const SizedBox(height: 4),
                    Text(
                      '${matchingTracks.length} Tracks · ${_formatTotalDuration(totalDurationMs)}'
                      '${formats.isNotEmpty ? ' · $formats' : ''}',
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 13, color: FalizColors.textSecondary),
                    ),
                    const SizedBox(height: 18),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        FalizGlowButton(
                          onPressed: matchingTracks.isEmpty
                              ? null
                              : () => handler.playQueue(matchingTracks, 0),
                          padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 12),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.play_arrow_rounded, size: 20),
                              SizedBox(width: 6),
                              Text('Play'),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        LiquidGlassCard(
                          borderRadius: 24,
                          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                          onTap: matchingTracks.isEmpty
                              ? null
                              : () {
                                  final shuffled = List<AudioTrack>.from(matchingTracks)..shuffle();
                                  handler.playQueue(shuffled, 0);
                                },
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.shuffle_rounded, size: 18, color: Colors.white),
                              SizedBox(width: 6),
                              Text(
                                'Shuffle',
                                style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    if (type == CollectionDetailType.artist && artistAlbums.isNotEmpty) ...[
                      const SizedBox(height: 24),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text(
                            'Albums',
                            style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                          ),
                          Text(
                            '${artistAlbums.length} ${artistAlbums.length == 1 ? 'Album' : 'Albums'}',
                            style: const TextStyle(fontSize: 12, color: FalizColors.textLavender),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      SizedBox(
                        height: 158,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: artistAlbums.length,
                          separatorBuilder: (_, __) => const SizedBox(width: 12),
                          itemBuilder: (_, idx) {
                            final albumEntry = artistAlbums.entries.elementAt(idx);
                            final first = albumEntry.value.first;
                            return GestureDetector(
                              onTap: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute(
                                    builder: (_) => CollectionDetailScreen(
                                      type: CollectionDetailType.album,
                                      title: albumEntry.key,
                                    ),
                                  ),
                                );
                              },
                              child: SizedBox(
                                width: 118,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    TrackArtworkWidget(
                                      artworkPath: first.artworkPath,
                                      size: 114,
                                      radius: 18,
                                    ),
                                    const SizedBox(height: 6),
                                    Text(
                                      albumEntry.key,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    Text(
                                      '${albumEntry.value.length} tracks',
                                      style: const TextStyle(
                                        fontSize: 11,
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
                    const SizedBox(height: 22),
                    Text(
                      type == CollectionDetailType.artist ? 'Top Tracks' : 'Tracks',
                      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 10),
                    ...List.generate(matchingTracks.length, (idx) {
                      final t = matchingTracks[idx];
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: LiquidGlassCard(
                          borderRadius: 18,
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          onTap: () => handler.playQueue(matchingTracks, idx),
                          child: Row(
                            children: [
                              TrackArtworkWidget(
                                artworkPath: t.artworkPath,
                                size: 48,
                                radius: 12,
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      t.title,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w600,
                                        fontSize: 15,
                                      ),
                                    ),
                                    Text(
                                      type == CollectionDetailType.artist ? t.album : t.artist,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: FalizColors.textSecondary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                _formatDuration(t.durationMs),
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: FalizColors.textSecondary,
                                ),
                              ),
                              const SizedBox(width: 10),
                              GlassCircleButton(
                                icon: Icons.play_arrow_rounded,
                                size: 38,
                                onPressed: () => handler.playQueue(matchingTracks, idx),
                              ),
                            ],
                          ),
                        ),
                      );
                    }),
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
