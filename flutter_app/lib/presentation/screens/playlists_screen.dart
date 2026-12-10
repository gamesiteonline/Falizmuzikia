import 'dart:io';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../domain/models/audio_track.dart';
import '../../logic/providers/music_providers.dart';
import '../widgets/mini_player.dart';

class PlaylistsScreen extends ConsumerWidget {
  final VoidCallback? onBack;

  const PlaylistsScreen({super.key, this.onBack});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final playlists = ref.watch(playlistsProvider);
    final tracks = ref.watch(tracksProvider).valueOrNull ?? [];
    final favorites = tracks.where((t) => t.isFavorite).toList();
    final handler = ref.watch(audioHandlerProvider);
    final accent = ref.watch(accentThemeProvider);
    final primary = FalizColors.primaryFor(accent);
    final secondary = FalizColors.secondaryFor(accent);

    Future<void> promptCreate() async {
      final ctrl = TextEditingController();
      final name = await showDialog<String>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Create Playlist'),
          content: TextField(
            controller: ctrl,
            decoration: const InputDecoration(hintText: 'Playlist name'),
            autofocus: true,
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            FilledButton(
              onPressed: () => Navigator.pop(ctx, ctrl.text),
              child: const Text('Create'),
            ),
          ],
        ),
      );
      if (name != null && name.trim().isNotEmpty) {
        await ref.read(playlistsProvider.notifier).create(name);
      }
    }

    final recentPlaylists = playlists.where((p) => p.lastPlayedAtMs != null).toList()
      ..sort((a, b) => (b.lastPlayedAtMs ?? 0).compareTo(a.lastPlayedAtMs ?? 0));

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
                  'Playlists',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Colors.white),
                ),
                GlassCircleButton(
                  icon: Icons.add_rounded,
                  activeGlow: true,
                  onPressed: promptCreate,
                ),
              ],
            ),
            const SizedBox(height: 18),

            // 3-column / responsive visual playlist grid matching Screen 5
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 3,
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
              childAspectRatio: 0.78,
              children: [
                // Create Playlist card
                LiquidGlassCard(
                  borderRadius: 20,
                  padding: const EdgeInsets.all(10),
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      primary.withValues(alpha: 0.65),
                      secondary.withValues(alpha: 0.40),
                    ],
                  ),
                  onTap: promptCreate,
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white.withValues(alpha: 0.18),
                        ),
                        child: const Icon(Icons.add_rounded, size: 28, color: Colors.white),
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        'Create Playlist',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                ),

                // Favorites card
                LiquidGlassCard(
                  borderRadius: 20,
                  padding: const EdgeInsets.all(10),
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      FalizColors.magentaAccent.withValues(alpha: 0.65),
                      const Color(0xFF4C1D95).withValues(alpha: 0.7),
                    ],
                  ),
                  onTap: favorites.isEmpty ? null : () => handler.playQueue(favorites, 0),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.favorite_rounded, size: 42, color: Colors.white),
                      const SizedBox(height: 10),
                      const Text(
                        'Favorites',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                      ),
                      Text(
                        '${favorites.length} songs',
                        style: const TextStyle(fontSize: 10, color: FalizColors.textSecondary),
                      ),
                    ],
                  ),
                ),

                // Custom playlists
                ...playlists.map((pl) {
                  final resolved = pl.trackIds
                      .map((id) => tracks.where((t) => t.id == id).firstOrNull)
                      .whereType<AudioTrack>()
                      .toList();
                  final coverPath = pl.coverImagePath ?? resolved.firstOrNull?.artworkPath;
                  final hasFile = coverPath != null && File(coverPath).existsSync();

                  return GestureDetector(
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => _PlaylistDetailScreen(playlistId: pl.id),
                        ),
                      );
                    },
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(20),
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          if (hasFile)
                            Image.file(File(coverPath), fit: BoxFit.cover)
                          else
                            Image.asset('assets/images/faliz_default_cover.jpg', fit: BoxFit.cover),
                          Container(
                            decoration: const BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                colors: [Color(0x11000000), Color(0xCC0D0726)],
                              ),
                            ),
                          ),
                          Positioned(
                            left: 8,
                            right: 8,
                            bottom: 8,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  pl.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                                ),
                                Text(
                                  '${resolved.length} songs',
                                  style: const TextStyle(
                                    fontSize: 10,
                                    color: FalizColors.textSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                }),
              ],
            ),

            const SizedBox(height: 24),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Recently Played',
                  style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                ),
                Text(
                  '${playlists.length} total',
                  style: const TextStyle(fontSize: 12, color: FalizColors.textLavender),
                ),
              ],
            ),
            const SizedBox(height: 10),
            if (playlists.isEmpty)
              LiquidGlassCard(
                child: const Text(
                  'Create custom playlists to organize local albums, genres, or road-trip mixes.',
                  style: TextStyle(fontSize: 13, color: FalizColors.textSecondary),
                ),
              )
            else
              ...(recentPlaylists.isNotEmpty ? recentPlaylists : playlists).map((pl) {
                final resolved = pl.trackIds
                    .map((id) => tracks.where((t) => t.id == id).firstOrNull)
                    .whereType<AudioTrack>()
                    .toList();
                final totalMins = resolved.fold<int>(0, (acc, t) => acc + t.durationMs) ~/ 60000;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: LiquidGlassCard(
                    borderRadius: 18,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                    onTap: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => _PlaylistDetailScreen(playlistId: pl.id),
                        ),
                      );
                    },
                    child: Row(
                      children: [
                        TrackArtworkWidget(
                          artworkPath: pl.coverImagePath ?? resolved.firstOrNull?.artworkPath,
                          size: 50,
                          radius: 12,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                pl.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
                              ),
                              Text(
                                '${resolved.length} songs · $totalMins min',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: FalizColors.textSecondary,
                                ),
                              ),
                            ],
                          ),
                        ),
                        GlassCircleButton(
                          icon: Icons.play_arrow_rounded,
                          size: 38,
                          onPressed: () {
                            if (resolved.isNotEmpty) {
                              ref.read(playlistsProvider.notifier).markPlayed(pl);
                              handler.playQueue(resolved, 0);
                            }
                          },
                        ),
                      ],
                    ),
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}

class _PlaylistDetailScreen extends ConsumerWidget {
  final String playlistId;
  const _PlaylistDetailScreen({required this.playlistId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final playlists = ref.watch(playlistsProvider);
    final pl = playlists.where((p) => p.id == playlistId).firstOrNull;
    final allTracks = ref.watch(tracksProvider).valueOrNull ?? [];
    final handler = ref.watch(audioHandlerProvider);
    final accent = ref.watch(accentThemeProvider);
    final backdrop = ref.watch(backdropModeProvider);

    if (pl == null) {
      return const Scaffold(body: Center(child: Text('Playlist not found')));
    }

    final resolved = pl.trackIds
        .map((id) => allTracks.where((t) => t.id == id).firstOrNull)
        .whereType<AudioTrack>()
        .toList();

    Future<void> pickCoverImage() async {
      final result = await FilePicker.platform.pickFiles(type: FileType.image);
      final path = result?.files.single.path;
      if (path != null) {
        await ref.read(playlistsProvider.notifier).updateCover(pl, path);
      }
    }

    Future<void> addSongsDialog() async {
      await showModalBottomSheet(
        context: context,
        backgroundColor: const Color(0xFF1A1142),
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        builder: (ctx) => SafeArea(
          child: Column(
            children: [
              const Padding(
                padding: EdgeInsets.all(16),
                child: Text(
                  'Add Local Songs',
                  style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                ),
              ),
              Expanded(
                child: ListView.builder(
                  itemCount: allTracks.length,
                  itemBuilder: (_, idx) {
                    final t = allTracks[idx];
                    return ListTile(
                      leading: TrackArtworkWidget(artworkPath: t.artworkPath, size: 40, radius: 8),
                      title: Text(t.title, maxLines: 1, overflow: TextOverflow.ellipsis),
                      subtitle: Text(t.artist, maxLines: 1),
                      trailing: const Icon(Icons.add_circle_outline_rounded),
                      onTap: () async {
                        await ref.read(playlistsProvider.notifier).addTrack(pl, t.id);
                      },
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      body: FalizAmbientBackground(
        mode: backdrop,
        accent: accent,
        child: SafeArea(
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 6),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    GlassCircleButton(
                      icon: Icons.chevron_left_rounded,
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                    Expanded(
                      child: Text(
                        pl.name,
                        textAlign: TextAlign.center,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                      ),
                    ),
                    Row(
                      children: [
                        GlassCircleButton(
                          icon: Icons.edit_rounded,
                          onPressed: () async {
                            final ctrl = TextEditingController(text: pl.name);
                            final renamed = await showDialog<String>(
                              context: context,
                              builder: (ctx) => AlertDialog(
                                title: const Text('Rename Playlist'),
                                content: TextField(controller: ctrl),
                                actions: [
                                  TextButton(
                                    onPressed: () => Navigator.pop(ctx),
                                    child: const Text('Cancel'),
                                  ),
                                  FilledButton(
                                    onPressed: () => Navigator.pop(ctx, ctrl.text),
                                    child: const Text('Save'),
                                  ),
                                ],
                              ),
                            );
                            if (renamed != null && renamed.trim().isNotEmpty) {
                              await ref.read(playlistsProvider.notifier).rename(pl, renamed);
                            }
                          },
                        ),
                        const SizedBox(width: 8),
                        GlassCircleButton(
                          icon: Icons.delete_outline_rounded,
                          onPressed: () async {
                            await ref.read(playlistsProvider.notifier).delete(pl.id);
                            if (context.mounted) Navigator.of(context).pop();
                          },
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10),
                child: Row(
                  children: [
                    GestureDetector(
                      onTap: pickCoverImage,
                      child: Stack(
                        children: [
                          TrackArtworkWidget(
                            artworkPath: pl.coverImagePath ?? resolved.firstOrNull?.artworkPath,
                            size: 86,
                            radius: 18,
                          ),
                          Positioned(
                            right: 4,
                            bottom: 4,
                            child: Container(
                              padding: const EdgeInsets.all(4),
                              decoration: const BoxDecoration(
                                color: Colors.black54,
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(Icons.photo_camera_rounded, size: 14),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${resolved.length} songs',
                            style: const TextStyle(fontSize: 13, color: FalizColors.textLavender),
                          ),
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              FalizGlowButton(
                                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                                onPressed: resolved.isEmpty
                                    ? null
                                    : () {
                                        ref.read(playlistsProvider.notifier).markPlayed(pl);
                                        handler.playQueue(resolved, 0);
                                      },
                                child: const Text('Play All'),
                              ),
                              OutlinedButton.icon(
                                onPressed: addSongsDialog,
                                icon: const Icon(Icons.add_rounded, size: 16),
                                label: const Text('Add'),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: ReorderableListView.builder(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 30),
                  itemCount: resolved.length,
                  onReorder: (oldIndex, newIndex) {
                    if (newIndex > oldIndex) newIndex -= 1;
                    ref.read(playlistsProvider.notifier).reorderTrack(pl, oldIndex, newIndex);
                  },
                  itemBuilder: (context, idx) {
                    final t = resolved[idx];
                    return Padding(
                      key: ValueKey('${t.id}_$idx'),
                      padding: const EdgeInsets.only(bottom: 8),
                      child: LiquidGlassCard(
                        borderRadius: 16,
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        onTap: () {
                          ref.read(playlistsProvider.notifier).markPlayed(pl);
                          handler.playQueue(resolved, idx);
                        },
                        child: Row(
                          children: [
                            TrackArtworkWidget(artworkPath: t.artworkPath, size: 42, radius: 10),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(t.title, maxLines: 1, overflow: TextOverflow.ellipsis),
                                  Text(
                                    t.artist,
                                    maxLines: 1,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: FalizColors.textSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              icon: const Icon(Icons.remove_circle_outline_rounded),
                              onPressed: () =>
                                  ref.read(playlistsProvider.notifier).removeTrackAt(pl, idx),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
