import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../domain/models/audio_track.dart';
import '../../logic/providers/music_providers.dart';
import '../widgets/mini_player.dart';
import 'collection_detail_screen.dart';

class LibraryScreen extends ConsumerStatefulWidget {
  final VoidCallback? onBack;
  final bool initialFavoritesOnly;

  const LibraryScreen({
    super.key,
    this.onBack,
    this.initialFavoritesOnly = false,
  });

  @override
  ConsumerState<LibraryScreen> createState() => _LibraryScreenState();
}

class _LibraryScreenState extends ConsumerState<LibraryScreen> {
  late LibraryCategory _category;
  SortField _sortField = SortField.title;
  SortOrder _sortOrder = SortOrder.ascending;
  String _searchQuery = '';
  bool _showSortPanel = false;

  @override
  void initState() {
    super.initState();
    _category = widget.initialFavoritesOnly
        ? LibraryCategory.favorites
        : LibraryCategory.allSongs;
  }

  @override
  void didUpdateWidget(covariant LibraryScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.initialFavoritesOnly && !oldWidget.initialFavoritesOnly) {
      _category = LibraryCategory.favorites;
    }
  }

  String _formatDuration(int ms) {
    final totalSec = ms ~/ 1000;
    final mins = totalSec ~/ 60;
    final secs = totalSec % 60;
    return '$mins:${secs.toString().padLeft(2, '0')}';
  }

  void _openTrackMenu(AudioTrack track, List<AudioTrack> currentList) {
    final handler = ref.read(audioHandlerProvider);
    final playlists = ref.read(playlistsProvider);

    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF1A1142),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: TrackArtworkWidget(artworkPath: track.artworkPath, size: 42, radius: 10),
              title: Text(track.title, maxLines: 1, overflow: TextOverflow.ellipsis),
              subtitle: Text('${track.artist} · ${track.album}', maxLines: 1),
            ),
            const Divider(color: Colors.white12),
            ListTile(
              leading: const Icon(Icons.playlist_play_rounded),
              title: const Text('Play Next'),
              onTap: () {
                Navigator.pop(ctx);
                handler.playNext(track);
              },
            ),
            ListTile(
              leading: const Icon(Icons.queue_music_rounded),
              title: const Text('Add to Queue'),
              onTap: () {
                Navigator.pop(ctx);
                handler.addToQueue(track);
              },
            ),
            ListTile(
              leading: const Icon(Icons.album_rounded),
              title: const Text('View Album'),
              onTap: () {
                Navigator.pop(ctx);
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => CollectionDetailScreen(
                      type: CollectionDetailType.album,
                      title: track.album,
                    ),
                  ),
                );
              },
            ),
            ListTile(
              leading: const Icon(Icons.person_rounded),
              title: const Text('View Artist'),
              onTap: () {
                Navigator.pop(ctx);
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => CollectionDetailScreen(
                      type: CollectionDetailType.artist,
                      title: track.artist,
                    ),
                  ),
                );
              },
            ),
            ListTile(
              leading: Icon(track.isFavorite ? Icons.favorite_rounded : Icons.favorite_border_rounded),
              title: Text(track.isFavorite ? 'Remove from Liked Songs' : 'Add to Liked Songs'),
              onTap: () {
                Navigator.pop(ctx);
                ref.read(tracksProvider.notifier).toggleFavorite(track);
              },
            ),
            if (playlists.isNotEmpty)
              ListTile(
                leading: const Icon(Icons.playlist_add_rounded),
                title: const Text('Add to Playlist'),
                onTap: () {
                  Navigator.pop(ctx);
                  _pickPlaylistForTrack(track);
                },
              ),
          ],
        ),
      ),
    );
  }

  void _pickPlaylistForTrack(AudioTrack track) {
    final playlists = ref.read(playlistsProvider);
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF1A1142),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Add to Playlist', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
            ),
            ...playlists.map(
              (pl) => ListTile(
                leading: const Icon(Icons.queue_music_rounded),
                title: Text(pl.name),
                subtitle: Text('${pl.trackIds.length} songs'),
                onTap: () {
                  ref.read(playlistsProvider.notifier).addTrack(pl, track.id);
                  Navigator.pop(ctx);
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final tracksAsync = ref.watch(tracksProvider);
    final playlists = ref.watch(playlistsProvider);
    final handler = ref.watch(audioHandlerProvider);
    final accent = ref.watch(accentThemeProvider);
    final primary = FalizColors.primaryFor(accent);
    final secondary = FalizColors.secondaryFor(accent);

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 12, 18, 10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  GlassCircleButton(
                    icon: Icons.chevron_left_rounded,
                    onPressed: widget.onBack ?? () {},
                  ),
                  const Text(
                    'My Music',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Colors.white),
                  ),
                  GlassCircleButton(
                    icon: _category == LibraryCategory.favorites
                        ? Icons.favorite_rounded
                        : Icons.favorite_border_rounded,
                    activeGlow: _category == LibraryCategory.favorites,
                    onPressed: () {
                      setState(() {
                        _category = _category == LibraryCategory.favorites
                            ? LibraryCategory.allSongs
                            : LibraryCategory.favorites;
                      });
                    },
                  ),
                ],
              ),
            ),
            SizedBox(
              height: 40,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 18),
                children: [
                  (LibraryCategory.allSongs, 'All'),
                  (LibraryCategory.playlists, 'Playlists'),
                  (LibraryCategory.folders, 'Downloads'),
                  (LibraryCategory.favorites, 'Liked Songs'),
                  (LibraryCategory.albums, 'Albums'),
                  (LibraryCategory.artists, 'Artists'),
                  (LibraryCategory.genres, 'Genres'),
                ].map((entry) {
                  final active = _category == entry.$1;
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: GestureDetector(
                      onTap: () => setState(() => _category = entry.$1),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                        decoration: BoxDecoration(
                          gradient: active ? LinearGradient(colors: [primary, secondary]) : null,
                          color: active ? null : Colors.white.withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: active ? Colors.transparent : Colors.white.withValues(alpha: 0.22),
                          ),
                        ),
                        child: Text(
                          entry.$2,
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 10),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 18),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      decoration: InputDecoration(
                        hintText: 'Search songs, artists, albums...',
                        prefixIcon: const Icon(Icons.search_rounded),
                        isDense: true,
                        filled: true,
                        fillColor: Colors.white.withValues(alpha: 0.09),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(22),
                          borderSide: BorderSide(color: Colors.white.withValues(alpha: 0.22)),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(22),
                          borderSide: BorderSide(color: Colors.white.withValues(alpha: 0.18)),
                        ),
                      ),
                      onChanged: (v) => setState(() => _searchQuery = v),
                    ),
                  ),
                  const SizedBox(width: 8),
                  GlassCircleButton(
                    icon: Icons.tune_rounded,
                    activeGlow: _showSortPanel,
                    onPressed: () => setState(() => _showSortPanel = !_showSortPanel),
                  ),
                ],
              ),
            ),
            if (_showSortPanel)
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 10, 18, 2),
                child: LiquidGlassCard(
                  borderRadius: 18,
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                  child: Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      const Text('Sort:', style: TextStyle(fontSize: 12, color: FalizColors.textLavender)),
                      for (final entry in const [
                        (SortField.title, 'Name'),
                        (SortField.artist, 'Artist'),
                        (SortField.album, 'Album'),
                        (SortField.duration, 'Duration'),
                      ])
                        ChoiceChip(
                          label: Text(entry.$2, style: const TextStyle(fontSize: 12)),
                          selected: _sortField == entry.$1,
                          onSelected: (_) => setState(() => _sortField = entry.$1),
                        ),
                      IconButton(
                        icon: Icon(
                          _sortOrder == SortOrder.ascending
                              ? Icons.arrow_upward_rounded
                              : Icons.arrow_downward_rounded,
                          size: 18,
                        ),
                        onPressed: () {
                          setState(() {
                            _sortOrder = _sortOrder == SortOrder.ascending
                                ? SortOrder.descending
                                : SortOrder.ascending;
                          });
                        },
                      ),
                    ],
                  ),
                ),
              ),
            const SizedBox(height: 8),
            Expanded(
              child: tracksAsync.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (e, _) => Center(child: Text('Error: $e')),
                data: (allTracks) {
                  final searched = LibrarySorting.search(allTracks, _searchQuery);

                  if (_category == LibraryCategory.playlists) {
                    return ListView.builder(
                      padding: const EdgeInsets.fromLTRB(18, 4, 18, 136),
                      itemCount: playlists.length,
                      itemBuilder: (_, idx) {
                        final pl = playlists[idx];
                        final q = pl.trackIds
                            .map((id) => allTracks.where((t) => t.id == id).firstOrNull)
                            .whereType<AudioTrack>()
                            .toList();
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: LiquidGlassCard(
                            borderRadius: 18,
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                            onTap: q.isEmpty
                                ? null
                                : () {
                                    ref.read(playlistsProvider.notifier).markPlayed(pl);
                                    handler.playQueue(q, 0);
                                  },
                            child: Row(
                              children: [
                                TrackArtworkWidget(
                                  artworkPath: pl.coverImagePath ?? q.firstOrNull?.artworkPath,
                                  size: 48,
                                  radius: 12,
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(pl.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                                      Text(
                                        '${q.length} songs',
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
                                    if (q.isNotEmpty) {
                                      ref.read(playlistsProvider.notifier).markPlayed(pl);
                                      handler.playQueue(q, 0);
                                    }
                                  },
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    );
                  }

                  if (_category == LibraryCategory.albums ||
                      _category == LibraryCategory.artists ||
                      _category == LibraryCategory.genres ||
                      _category == LibraryCategory.folders) {
                    final groups = <String, List<AudioTrack>>{};
                    for (final t in searched) {
                      final key = switch (_category) {
                        LibraryCategory.albums => t.album,
                        LibraryCategory.artists => t.artist,
                        LibraryCategory.genres => t.genre.isEmpty ? 'Unknown Genre' : t.genre,
                        LibraryCategory.folders => t.folderPath,
                        _ => t.album,
                      };
                      groups.putIfAbsent(key, () => []).add(t);
                    }
                    final detailType = switch (_category) {
                      LibraryCategory.albums => CollectionDetailType.album,
                      LibraryCategory.artists => CollectionDetailType.artist,
                      LibraryCategory.genres => CollectionDetailType.genre,
                      _ => CollectionDetailType.folder,
                    };

                    return ListView.builder(
                      padding: const EdgeInsets.fromLTRB(18, 4, 18, 136),
                      itemCount: groups.length,
                      itemBuilder: (_, idx) {
                        final entry = groups.entries.elementAt(idx);
                        final display = detailType == CollectionDetailType.folder
                            ? entry.key.split('/').where((s) => s.isNotEmpty).lastOrNull ?? entry.key
                            : entry.key;
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: LiquidGlassCard(
                            borderRadius: 18,
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                            onTap: () {
                              Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder: (_) => CollectionDetailScreen(
                                    type: detailType,
                                    title: entry.key,
                                  ),
                                ),
                              );
                            },
                            child: Row(
                              children: [
                                TrackArtworkWidget(
                                  artworkPath: entry.value.first.artworkPath,
                                  size: 48,
                                  radius: detailType == CollectionDetailType.artist ? 24 : 12,
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        display,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(fontWeight: FontWeight.w600),
                                      ),
                                      Text(
                                        '${entry.value.length} tracks',
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: FalizColors.textSecondary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const Icon(Icons.chevron_right_rounded, color: FalizColors.textLavender),
                              ],
                            ),
                          ),
                        );
                      },
                    );
                  }

                  final filtered = _category == LibraryCategory.favorites
                      ? searched.where((t) => t.isFavorite).toList()
                      : searched;
                  final list = LibrarySorting.sort(filtered, _sortField, _sortOrder);

                  return StreamBuilder<AudioTrack?>(
                    stream: handler.currentTrackStream,
                    initialData: handler.currentTrack,
                    builder: (context, curSnap) {
                      final activeTrackId = curSnap.data?.id;
                      return StreamBuilder<bool>(
                        stream: handler.player.playingStream,
                        initialData: handler.player.playing,
                        builder: (context, playSnap) {
                          final isPlaying = playSnap.data ?? false;
                          return ListView.builder(
                            padding: const EdgeInsets.fromLTRB(18, 4, 18, 136),
                            itemCount: list.length,
                            itemBuilder: (_, idx) {
                              final track = list[idx];
                              final active = track.id == activeTrackId;
                              return Padding(
                                padding: const EdgeInsets.symmetric(vertical: 5),
                                child: LiquidGlassCard(
                                  borderRadius: 18,
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                                  borderColor: active
                                      ? primary.withValues(alpha: 0.7)
                                      : Colors.white.withValues(alpha: 0.14),
                                  onTap: () => handler.playQueue(list, idx),
                                  child: Row(
                                    children: [
                                      TrackArtworkWidget(
                                        artworkPath: track.artworkPath,
                                        size: 46,
                                        radius: 12,
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              track.title,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: TextStyle(
                                                fontWeight: FontWeight.w600,
                                                fontSize: 15,
                                                color: active ? FalizColors.textLavender : Colors.white,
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
                                      Text(
                                        _formatDuration(track.durationMs),
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: FalizColors.textSecondary,
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      GlassCircleButton(
                                        icon: active && isPlaying
                                            ? Icons.pause_rounded
                                            : Icons.play_arrow_rounded,
                                        size: 36,
                                        activeGlow: active,
                                        onPressed: () {
                                          if (active) {
                                            isPlaying ? handler.pause() : handler.play();
                                          } else {
                                            handler.playQueue(list, idx);
                                          }
                                        },
                                      ),
                                      IconButton(
                                        icon: const Icon(
                                          Icons.more_vert_rounded,
                                          size: 20,
                                          color: FalizColors.textSecondary,
                                        ),
                                        onPressed: () => _openTrackMenu(track, list),
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            },
                          );
                        },
                      );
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
}
