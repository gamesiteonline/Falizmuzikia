import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../domain/models/audio_track.dart';
import '../../logic/providers/music_providers.dart';
import '../screens/now_playing_screen.dart';

class TrackArtworkWidget extends StatelessWidget {
  final String? artworkPath;
  final double size;
  final double radius;

  const TrackArtworkWidget({
    super.key,
    required this.artworkPath,
    this.size = 48,
    this.radius = 12,
  });

  @override
  Widget build(BuildContext context) {
    final hasFile = artworkPath != null && File(artworkPath!).existsSync();
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: SizedBox(
        width: size,
        height: size,
        child: hasFile
            ? Image.file(File(artworkPath!), fit: BoxFit.cover)
            : Image.asset('assets/images/faliz_default_cover.jpg', fit: BoxFit.cover),
      ),
    );
  }
}

class MiniPlayer extends ConsumerWidget {
  const MiniPlayer({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final handler = ref.watch(audioHandlerProvider);

    return StreamBuilder<AudioTrack?>(
      stream: handler.currentTrackStream,
      initialData: handler.currentTrack,
      builder: (context, trackSnap) {
        final track = trackSnap.data;
        if (track == null) return const SizedBox.shrink();

        return Padding(
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
          child: LiquidGlassCard(
            borderRadius: 18,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const NowPlayingScreen()),
              );
            },
            child: Row(
              children: [
                TrackArtworkWidget(artworkPath: track.artworkPath, size: 44, radius: 10),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        track.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontWeight: FontWeight.w600,
                          fontSize: 14,
                          color: FalizColors.textPrimary,
                        ),
                      ),
                      Text(
                        track.artist,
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
                StreamBuilder<bool>(
                  stream: handler.player.playingStream,
                  initialData: handler.player.playing,
                  builder: (context, playSnap) {
                    final playing = playSnap.data ?? false;
                    return IconButton(
                      icon: Icon(playing ? Icons.pause_rounded : Icons.play_arrow_rounded),
                      onPressed: () => playing ? handler.pause() : handler.play(),
                    );
                  },
                ),
                IconButton(
                  icon: const Icon(Icons.skip_next_rounded),
                  onPressed: handler.skipToNext,
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
