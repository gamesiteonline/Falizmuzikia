import 'dart:io';
import 'package:audio_metadata_reader/audio_metadata_reader.dart';
import 'package:on_audio_query/on_audio_query.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import '../../data/database/music_database.dart';
import '../../domain/models/audio_track.dart';

class MusicLibraryService {
  static const Set<String> supportedExtensions = {
    '.mp3',
    '.flac',
    '.wav',
    '.aac',
    '.m4a',
    '.ogg',
    '.opus',
  };

  final OnAudioQuery _audioQuery = OnAudioQuery();
  final MusicDatabase _db = MusicDatabase.instance;

  Future<Directory> _getArtworkCacheDir() async {
    final support = await getApplicationSupportDirectory();
    final dir = Directory(p.join(support.path, 'artwork_cache'));
    if (!await dir.exists()) {
      await dir.create(recursive: true);
    }
    return dir;
  }

  Future<void> clearArtworkCache() async {
    final dir = await _getArtworkCacheDir();
    if (await dir.exists()) {
      await dir.delete(recursive: true);
    }
    await _db.clearCachedArtworkPaths();
  }

  Future<List<AudioTrack>> scanLibrary({
    List<String> customFolders = const [],
    List<String> excludedFolders = const [],
  }) async {
    final existingTracks = await _db.getAllTracks();
    final existingByPath = {for (final t in existingTracks) t.filePath: t};
    final artDir = await _getArtworkCacheDir();

    final discoveredPaths = <String>{};
    final tracksToSave = <AudioTrack>[];

    // 1. Query Android MediaStore via on_audio_query
    try {
      final songs = await _audioQuery.querySongs(
        sortType: SongSortType.TITLE,
        orderType: OrderType.ASC_OR_SMALLER,
        uriType: UriType.EXTERNAL,
        ignoreCase: true,
      );

      for (final song in songs) {
        final filePath = song.data;
        if (filePath.isEmpty) continue;
        final ext = p.extension(filePath).toLowerCase();
        if (!supportedExtensions.contains(ext)) continue;

        final folderPath = p.dirname(filePath);
        if (_isExcluded(folderPath, excludedFolders)) continue;

        final file = File(filePath);
        if (!await file.exists()) continue;

        discoveredPaths.add(filePath);

        final prev = existingByPath[filePath];
        final stat = await file.stat();
        // Incremental scan: skip re-parsing unchanged files already indexed
        if (prev != null && prev.fileSize == stat.size && prev.artworkPath != null) {
          continue;
        }

        final parsed = await _extractAndCacheTrack(
          id: song.id.toString(),
          uri: song.uri ?? Uri.file(filePath).toString(),
          file: file,
          fallbackTitle: song.title,
          fallbackArtist: song.artist ?? 'Unknown Artist',
          fallbackAlbum: song.album ?? 'Unknown Album',
          fallbackGenre: song.genre ?? 'Unclassified',
          fallbackTrack: song.track ?? 0,
          fallbackDurationMs: song.duration ?? 0,
          artDir: artDir,
          previous: prev,
        );
        tracksToSave.add(parsed);
      }
    } catch (_) {
      // Fallback cleanly to custom SAF folders if MediaStore query fails
    }

    // 2. Scan user-selected Storage Access Framework folders
    for (final folder in customFolders) {
      if (_isExcluded(folder, excludedFolders)) continue;
      final dir = Directory(folder);
      if (!await dir.exists()) continue;

      await for (final entity in dir.list(recursive: true, followLinks: false)) {
        if (entity is! File) continue;
        final ext = p.extension(entity.path).toLowerCase();
        if (!supportedExtensions.contains(ext)) continue;

        final parent = p.dirname(entity.path);
        if (_isExcluded(parent, excludedFolders)) continue;
        if (discoveredPaths.contains(entity.path)) continue;

        discoveredPaths.add(entity.path);
        final prev = existingByPath[entity.path];
        final stat = await entity.stat();
        if (prev != null && prev.fileSize == stat.size) continue;

        final parsed = await _extractAndCacheTrack(
          id: entity.path.hashCode.toUnsigned(32).toString(),
          uri: Uri.file(entity.path).toString(),
          file: entity,
          fallbackTitle: p.basenameWithoutExtension(entity.path),
          fallbackArtist: 'Unknown Artist',
          fallbackAlbum: p.basename(parent),
          fallbackGenre: 'Unclassified',
          fallbackTrack: 0,
          fallbackDurationMs: 0,
          artDir: artDir,
          previous: prev,
        );
        tracksToSave.add(parsed);
      }
    }

    await _db.upsertTracks(tracksToSave);
    if (discoveredPaths.isNotEmpty) {
      await _db.deleteMissingTracks(discoveredPaths);
    }

    return _db.getAllTracks();
  }

  bool _isExcluded(String folderPath, List<String> excludedFolders) {
    final normalized = folderPath.toLowerCase();
    return excludedFolders.any((ex) => normalized.startsWith(ex.toLowerCase()));
  }

  Future<AudioTrack> _extractAndCacheTrack({
    required String id,
    required String uri,
    required File file,
    required String fallbackTitle,
    required String fallbackArtist,
    required String fallbackAlbum,
    required String fallbackGenre,
    required int fallbackTrack,
    required int fallbackDurationMs,
    required Directory artDir,
    AudioTrack? previous,
  }) async {
    String title = fallbackTitle;
    String artist = fallbackArtist;
    String album = fallbackAlbum;
    String genre = fallbackGenre;
    int trackNumber = fallbackTrack;
    int durationMs = fallbackDurationMs;
    String? artworkPath = previous?.artworkPath;
    String? embeddedLyrics = previous?.embeddedLyrics;

    try {
      final metadata = readMetadata(file, getImage: artworkPath == null);
      if ((metadata.title ?? '').trim().isNotEmpty) title = metadata.title!.trim();
      if ((metadata.artist ?? '').trim().isNotEmpty) artist = metadata.artist!.trim();
      if ((metadata.album ?? '').trim().isNotEmpty) album = metadata.album!.trim();
      if (metadata.genres.isNotEmpty) genre = metadata.genres.first;
      if (metadata.trackNumber != null && metadata.trackNumber! > 0) {
        trackNumber = metadata.trackNumber!;
      }
      if (metadata.duration != null && metadata.duration!.inMilliseconds > 0) {
        durationMs = metadata.duration!.inMilliseconds;
      }
      if ((metadata.lyrics ?? '').trim().isNotEmpty) {
        embeddedLyrics = metadata.lyrics!.trim();
      }
      if (artworkPath == null && metadata.pictures.isNotEmpty) {
        final pic = metadata.pictures.first;
        final cachedArt = File(p.join(artDir.path, '${id}_art.jpg'));
        await cachedArt.writeAsBytes(pic.bytes, flush: true);
        artworkPath = cachedArt.path;
      }
    } catch (_) {
      // Corrupted metadata must never crash scanning
    }

    // Check for matching local .lrc file alongside the audio file
    String? lrcPath = previous?.lrcPath;
    if (lrcPath == null) {
      final candidate = File(p.setExtension(file.path, '.lrc'));
      if (await candidate.exists()) {
        lrcPath = candidate.path;
      }
    }

    final stat = await file.stat();
    return AudioTrack(
      id: id,
      uri: uri,
      filePath: file.path,
      title: title,
      artist: artist,
      album: album,
      genre: genre,
      trackNumber: trackNumber,
      durationMs: durationMs,
      fileSize: stat.size,
      folderPath: p.dirname(file.path),
      format: p.extension(file.path).replaceFirst('.', '').toUpperCase(),
      addedAtMs: previous?.addedAtMs ?? DateTime.now().millisecondsSinceEpoch,
      lastPlayedAtMs: previous?.lastPlayedAtMs,
      playCount: previous?.playCount ?? 0,
      isFavorite: previous?.isFavorite ?? false,
      artworkPath: artworkPath,
      embeddedLyrics: embeddedLyrics,
      lrcPath: lrcPath,
    );
  }
}
