import 'dart:io';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../domain/models/audio_track.dart';
import '../../logic/providers/music_providers.dart';
import '../widgets/mini_player.dart';
import 'collection_detail_screen.dart';
import 'equalizer_screen.dart';

class NowPlayingScreen extends ConsumerStatefulWidget {
  const NowPlayingScreen({super.key});

  @override
  ConsumerState<NowPlayingScreen> createState() => _NowPlayingScreenState();
}

class _NowPlayingScreenState extends ConsumerState<NowPlayingScreen> {
  bool _showLyrics = false;
  bool _showQueue = false;
  double _volume = 1.0;
  List<LyricLine> _lrcLines = [];

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _loadLrcForCurrent();
  }

  Future<void> _loadLrcForCurrent() async {
    final track = ref.read(audioHandlerProvider).currentTrack;
    if (track?.lrcPath != null) {
      final file = File(track!.lrcPath!);
      if (await file.exists()) {
        final raw = await file.readAsString();
        if (mounted) setState(() => _lrcLines = LrcParser.parse(raw));
        return;
      }
    }
    if (mounted) setState(() => _lrcLines = []);
  }

  String _fmt(Duration d) {
    final m = d.inMinutes;
    final s = d.inSeconds % 60;
    return '$m:${s.toString().padLeft(2, '0')}';
  }

  void _cycleRepeat() {
    final handler = ref.read(audioHandlerProvider);
    final next = switch (handler.repeatMode) {
      RepeatMode.off => RepeatMode.all,
      RepeatMode.all => RepeatMode.one,
      RepeatMode.one => RepeatMode.off,
    };
    setState(() => handler.setRepeatModeValue(next));
  }

  void _showTrackInfo(AudioTrack track) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Track Information'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Title: ${track.title}'),
            Text('Artist: ${track.artist}'),
            Text('Album: ${track.album}'),
            Text('Genre: ${track.genre}'),
            Text('Format: ${track.format.toUpperCase()}'),
            Text('Size: ${(track.fileSize / (1024 * 1024)).toStringAsFixed(2)} MB'),
            const SizedBox(height: 6),
            Text(
              'Path: ${track.filePath}',
              style: const TextStyle(fontSize: 11, color: FalizColors.textSecondary),
            ),
          ],
        ),
        actions: [
          FilledButton(onPressed: () => Navigator.pop(ctx), child: const Text('Close')),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final handler = ref.watch(audioHandlerProvider);
    final accent = ref.watch(accentThemeProvider);
    final backdrop = ref.watch(backdropModeProvider);
    final glowEnabled = ref.watch(artworkGlowProvider);
    final primary = FalizColors.primaryFor(accent);
    final secondary = FalizColors.secondaryFor(accent);

    return StreamBuilder<AudioTrack?>(
      stream: handler.currentTrackStream,
      initialData: handler.currentTrack,
      builder: (context, trackSnap) {
        final track = trackSnap.data;
        if (track == null) {
          return const Scaffold(body: Center(child: Text('No track loaded')));
        }

        final hasArt = track.artworkPath != null && File(track.artworkPath!).existsSync();

        return Scaffold(
          body: FalizAmbientBackground(
            mode: backdrop,
            accent: accent,
            child: Stack(
              children: [
                Positioned.fill(
                  child: Opacity(
                    opacity: 0.22,
                    child: hasArt
                        ? Image.file(File(track.artworkPath!), fit: BoxFit.cover)
                        : Image.asset('assets/images/faliz_default_cover.jpg', fit: BoxFit.cover),
                  ),
                ),
                Positioned.fill(
                  child: BackdropFilter(
                    filter: ImageFilter.blur(sigmaX: 44, sigmaY: 44),
                    child: Container(color: const Color(0x660B061F)),
                  ),
                ),
                SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 12),
                    child: Column(
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            GlassCircleButton(
                              icon: Icons.keyboard_arrow_down_rounded,
                              onPressed: () => Navigator.of(context).pop(),
                            ),
                            const Text(
                              'Now Playing',
                              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                            ),
                            GlassCircleButton(
                              icon: Icons.queue_music_rounded,
                              activeGlow: _showQueue,
                              onPressed: () => setState(() {
                                _showQueue = !_showQueue;
                                if (_showQueue) _showLyrics = false;
                              }),
                            ),
                          ],
                        ),
                        const Spacer(),
                        if (_showQueue)
                          SizedBox(
                            height: 280,
                            child: _buildQueueView(handler),
                          )
                        else if (_showLyrics)
                          SizedBox(
                            height: 280,
                            child: _buildLyricsView(track, handler),
                          )
                        else
                          Container(
                            width: 248,
                            height: 248,
                            padding: const EdgeInsets.all(4),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: LinearGradient(
                                colors: [
                                  primary,
                                  FalizColors.magentaAccent,
                                  FalizColors.electricBlue,
                                ],
                              ),
                              boxShadow: glowEnabled
                                  ? [
                                      BoxShadow(
                                        color: primary.withValues(alpha: 0.50),
                                        blurRadius: 42,
                                        spreadRadius: 6,
                                      ),
                                    ]
                                  : null,
                            ),
                            child: ClipOval(
                              child: hasArt
                                  ? Image.file(File(track.artworkPath!), fit: BoxFit.cover)
                                  : Image.asset('assets/images/faliz_default_cover.jpg', fit: BoxFit.cover),
                            ),
                          ),
                        const SizedBox(height: 22),
                        Text(
                          track.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          textAlign: TextAlign.center,
                          style: const TextStyle(fontSize: 23, fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 4),
                        GestureDetector(
                          onTap: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => CollectionDetailScreen(
                                  type: CollectionDetailType.artist,
                                  title: track.artist,
                                ),
                              ),
                            );
                          },
                          child: Text(
                            '${track.artist} · ${track.album}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              fontSize: 13,
                              color: FalizColors.textLavender,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                        const SizedBox(height: 20),
                        StreamBuilder<Duration>(
                          stream: handler.player.positionStream,
                          initialData: handler.player.position,
                          builder: (context, posSnap) {
                            final pos = posSnap.data ?? Duration.zero;
                            final dur =
                                handler.player.duration ?? Duration(milliseconds: track.durationMs);
                            final ratio = dur.inMilliseconds > 0
                                ? (pos.inMilliseconds / dur.inMilliseconds).clamp(0.0, 1.0)
                                : 0.0;
                            return Column(
                              children: [
                                SizedBox(
                                  height: 54,
                                  width: double.infinity,
                                  child: CustomPaint(
                                    painter: _SpectrumWaveformPainter(
                                      progress: ratio,
                                      primary: primary,
                                      secondary: secondary,
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Slider(
                                  value: pos.inMilliseconds.toDouble().clamp(
                                        0.0,
                                        dur.inMilliseconds > 0 ? dur.inMilliseconds.toDouble() : 1.0,
                                      ),
                                  max: dur.inMilliseconds > 0 ? dur.inMilliseconds.toDouble() : 1.0,
                                  onChanged: (v) => handler.seek(Duration(milliseconds: v.round())),
                                ),
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      _fmt(pos),
                                      style: const TextStyle(fontSize: 12, color: FalizColors.textLavender),
                                    ),
                                    Text(
                                      _fmt(dur),
                                      style: const TextStyle(fontSize: 12, color: FalizColors.textLavender),
                                    ),
                                  ],
                                ),
                              ],
                            );
                          },
                        ),
                        const SizedBox(height: 12),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            IconButton(
                              icon: Icon(
                                Icons.shuffle_rounded,
                                color: handler.shuffleEnabled ? primary : Colors.white70,
                              ),
                              onPressed: () {
                                setState(() => handler.setShuffleEnabled(!handler.shuffleEnabled));
                              },
                            ),
                            IconButton(
                              icon: const Icon(Icons.skip_previous_rounded, size: 34),
                              onPressed: handler.skipToPrevious,
                            ),
                            StreamBuilder<bool>(
                              stream: handler.player.playingStream,
                              initialData: handler.player.playing,
                              builder: (context, playSnap) {
                                final playing = playSnap.data ?? false;
                                return GestureDetector(
                                  onTap: () => playing ? handler.pause() : handler.play(),
                                  child: Container(
                                    width: 68,
                                    height: 68,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      gradient: LinearGradient(colors: [primary, secondary]),
                                      boxShadow: [
                                        BoxShadow(
                                          color: primary.withValues(alpha: 0.55),
                                          blurRadius: 24,
                                        ),
                                      ],
                                    ),
                                    child: Icon(
                                      playing ? Icons.pause_rounded : Icons.play_arrow_rounded,
                                      size: 34,
                                      color: Colors.white,
                                    ),
                                  ),
                                );
                              },
                            ),
                            IconButton(
                              icon: const Icon(Icons.skip_next_rounded, size: 34),
                              onPressed: handler.skipToNext,
                            ),
                            IconButton(
                              icon: Icon(
                                handler.repeatMode == RepeatMode.one
                                    ? Icons.repeat_one_rounded
                                    : Icons.repeat_rounded,
                                color: handler.repeatMode != RepeatMode.off ? primary : Colors.white70,
                              ),
                              onPressed: _cycleRepeat,
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceAround,
                          children: [
                            IconButton(
                              tooltip: 'Favorite',
                              icon: Icon(
                                track.isFavorite
                                    ? Icons.favorite_rounded
                                    : Icons.favorite_border_rounded,
                                color: track.isFavorite ? FalizColors.magentaAccent : Colors.white70,
                              ),
                              onPressed: () =>
                                  ref.read(tracksProvider.notifier).toggleFavorite(track),
                            ),
                            IconButton(
                              tooltip: 'Lyrics',
                              icon: Icon(
                                Icons.lyrics_rounded,
                                color: _showLyrics ? primary : Colors.white70,
                              ),
                              onPressed: () => setState(() {
                                _showLyrics = !_showLyrics;
                                if (_showLyrics) _showQueue = false;
                              }),
                            ),
                            IconButton(
                              tooltip: 'Equalizer',
                              icon: const Icon(Icons.equalizer_rounded, color: Colors.white70),
                              onPressed: () {
                                Navigator.of(context).push(
                                  MaterialPageRoute(builder: (_) => const EqualizerScreen()),
                                );
                              },
                            ),
                            IconButton(
                              tooltip: 'Track Info',
                              icon: const Icon(Icons.info_outline_rounded, color: Colors.white70),
                              onPressed: () => _showTrackInfo(track),
                            ),
                          ],
                        ),
                        Row(
                          children: [
                            const Icon(Icons.volume_down_rounded, size: 18, color: FalizColors.textSecondary),
                            Expanded(
                              child: Slider(
                                value: _volume,
                                onChanged: (v) {
                                  setState(() => _volume = v);
                                  handler.setVolumeValue(v);
                                },
                              ),
                            ),
                            const Icon(Icons.volume_up_rounded, size: 18, color: FalizColors.textSecondary),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildQueueView(dynamic handler) {
    final queue = handler.queueTracks as List<AudioTrack>;
    final currentIdx = handler.currentIndex as int;
    return LiquidGlassCard(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Up Next (${queue.length} tracks)',
            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: ListView.builder(
              itemCount: queue.length,
              itemBuilder: (_, idx) {
                final t = queue[idx];
                final active = idx == currentIdx;
                return ListTile(
                  dense: true,
                  leading: TrackArtworkWidget(artworkPath: t.artworkPath, size: 38, radius: 8),
                  title: Text(
                    t.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontWeight: active ? FontWeight.w700 : FontWeight.w500,
                      color: active ? FalizColors.textLavender : Colors.white,
                    ),
                  ),
                  subtitle: Text(t.artist, maxLines: 1),
                  onTap: () => handler.playQueue(queue, idx),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLyricsView(AudioTrack track, dynamic handler) {
    return LiquidGlassCard(
      child: _lrcLines.isNotEmpty
          ? StreamBuilder<Duration>(
              stream: handler.player.positionStream,
              builder: (context, snap) {
                final active = LrcParser.activeIndexAt(_lrcLines, snap.data ?? Duration.zero);
                return ListView.builder(
                  itemCount: _lrcLines.length,
                  itemBuilder: (_, idx) {
                    final line = _lrcLines[idx];
                    final isCur = idx == active;
                    return ListTile(
                      title: Text(
                        line.text,
                        style: TextStyle(
                          color: isCur ? Colors.white : FalizColors.textSecondary,
                          fontWeight: isCur ? FontWeight.w700 : FontWeight.w400,
                        ),
                      ),
                      onTap: () => handler.seek(line.timestamp),
                    );
                  },
                );
              },
            )
          : SingleChildScrollView(
              child: Text(
                track.embeddedLyrics ?? 'No embedded or .lrc lyrics available for this track.',
                style: const TextStyle(height: 1.6),
              ),
            ),
    );
  }
}

class _SpectrumWaveformPainter extends CustomPainter {
  final double progress;
  final Color primary;
  final Color secondary;

  static const List<double> _bars = [
    0.22, 0.35, 0.28, 0.52, 0.38, 0.68, 0.45, 0.86, 0.96, 0.70,
    0.45, 0.32, 0.58, 0.88, 0.62, 0.42, 0.28, 0.54, 0.78, 0.92,
    0.96, 0.72, 0.48, 0.36, 0.64, 0.84, 0.56, 0.38, 0.24, 0.46,
    0.68, 0.44, 0.28, 0.20,
  ];

  _SpectrumWaveformPainter({
    required this.progress,
    required this.primary,
    required this.secondary,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final midY = size.height / 2;
    final step = size.width / _bars.length;
    final barW = (step * 0.56).clamp(2.2, 4.2);

    for (var i = 0; i < _bars.length; i++) {
      final halfH = _bars[i] * (size.height * 0.46);
      final x = i * step + (step - barW) / 2;
      final t = i / (_bars.length - 1);
      final isPlayed = t <= progress;
      final activeColor = Color.lerp(
        Color.lerp(FalizColors.magentaAccent, primary, t)!,
        secondary,
        t,
      )!;
      final paint = Paint()
        ..color = isPlayed ? activeColor : Colors.white.withValues(alpha: 0.26);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(x, midY - halfH, barW, halfH * 2),
          Radius.circular(barW / 2),
        ),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _SpectrumWaveformPainter oldDelegate) {
    return oldDelegate.progress != progress || oldDelegate.primary != primary;
  }
}
