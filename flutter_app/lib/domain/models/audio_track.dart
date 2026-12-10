enum RepeatMode { off, all, one }

enum LibraryCategory {
  allSongs,
  albums,
  artists,
  genres,
  folders,
  playlists,
  favorites,
  recentlyAdded,
  recentlyPlayed,
  mostPlayed,
}

enum CollectionDetailType {
  album,
  artist,
  genre,
  folder,
}

enum SortField {
  title,
  artist,
  album,
  duration,
  dateAdded,
  recentlyPlayed,
}

enum SortOrder { ascending, descending }

class AudioTrack {
  final String id;
  final String uri;
  final String filePath;
  final String title;
  final String artist;
  final String album;
  final String genre;
  final int trackNumber;
  final int durationMs;
  final int fileSize;
  final String folderPath;
  final String format;
  final int addedAtMs;
  final int? lastPlayedAtMs;
  final int playCount;
  final bool isFavorite;
  final String? artworkPath;
  final String? embeddedLyrics;
  final String? lrcPath;

  const AudioTrack({
    required this.id,
    required this.uri,
    required this.filePath,
    required this.title,
    required this.artist,
    required this.album,
    required this.genre,
    required this.trackNumber,
    required this.durationMs,
    required this.fileSize,
    required this.folderPath,
    required this.format,
    required this.addedAtMs,
    this.lastPlayedAtMs,
    this.playCount = 0,
    this.isFavorite = false,
    this.artworkPath,
    this.embeddedLyrics,
    this.lrcPath,
  });

  AudioTrack copyWith({
    String? title,
    String? artist,
    String? album,
    String? genre,
    int? trackNumber,
    int? durationMs,
    int? lastPlayedAtMs,
    int? playCount,
    bool? isFavorite,
    String? artworkPath,
    String? embeddedLyrics,
    String? lrcPath,
  }) {
    return AudioTrack(
      id: id,
      uri: uri,
      filePath: filePath,
      title: title ?? this.title,
      artist: artist ?? this.artist,
      album: album ?? this.album,
      genre: genre ?? this.genre,
      trackNumber: trackNumber ?? this.trackNumber,
      durationMs: durationMs ?? this.durationMs,
      fileSize: fileSize,
      folderPath: folderPath,
      format: format,
      addedAtMs: addedAtMs,
      lastPlayedAtMs: lastPlayedAtMs ?? this.lastPlayedAtMs,
      playCount: playCount ?? this.playCount,
      isFavorite: isFavorite ?? this.isFavorite,
      artworkPath: artworkPath ?? this.artworkPath,
      embeddedLyrics: embeddedLyrics ?? this.embeddedLyrics,
      lrcPath: lrcPath ?? this.lrcPath,
    );
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'uri': uri,
        'file_path': filePath,
        'title': title,
        'artist': artist,
        'album': album,
        'genre': genre,
        'track_number': trackNumber,
        'duration_ms': durationMs,
        'file_size': fileSize,
        'folder_path': folderPath,
        'format': format,
        'added_at_ms': addedAtMs,
        'last_played_at_ms': lastPlayedAtMs,
        'play_count': playCount,
        'is_favorite': isFavorite ? 1 : 0,
        'artwork_path': artworkPath,
        'embedded_lyrics': embeddedLyrics,
        'lrc_path': lrcPath,
      };

  factory AudioTrack.fromMap(Map<String, dynamic> map) => AudioTrack(
        id: map['id'] as String,
        uri: map['uri'] as String,
        filePath: map['file_path'] as String,
        title: map['title'] as String,
        artist: map['artist'] as String,
        album: map['album'] as String,
        genre: map['genre'] as String,
        trackNumber: map['track_number'] as int,
        durationMs: map['duration_ms'] as int,
        fileSize: map['file_size'] as int,
        folderPath: map['folder_path'] as String,
        format: map['format'] as String,
        addedAtMs: map['added_at_ms'] as int,
        lastPlayedAtMs: map['last_played_at_ms'] as int?,
        playCount: map['play_count'] as int,
        isFavorite: (map['is_favorite'] as int) == 1,
        artworkPath: map['artwork_path'] as String?,
        embeddedLyrics: map['embedded_lyrics'] as String?,
        lrcPath: map['lrc_path'] as String?,
      );
}

class PlaylistModel {
  final String id;
  final String name;
  final List<String> trackIds;
  final int createdAtMs;
  final int updatedAtMs;
  final String? coverImagePath;
  final int? lastPlayedAtMs;

  const PlaylistModel({
    required this.id,
    required this.name,
    required this.trackIds,
    required this.createdAtMs,
    required this.updatedAtMs,
    this.coverImagePath,
    this.lastPlayedAtMs,
  });

  PlaylistModel copyWith({
    String? name,
    List<String>? trackIds,
    int? updatedAtMs,
    String? coverImagePath,
    int? lastPlayedAtMs,
  }) {
    return PlaylistModel(
      id: id,
      name: name ?? this.name,
      trackIds: trackIds ?? this.trackIds,
      createdAtMs: createdAtMs,
      updatedAtMs: updatedAtMs ?? this.updatedAtMs,
      coverImagePath: coverImagePath ?? this.coverImagePath,
      lastPlayedAtMs: lastPlayedAtMs ?? this.lastPlayedAtMs,
    );
  }
}

class LyricLine {
  final Duration timestamp;
  final String text;

  const LyricLine({required this.timestamp, required this.text});
}

class LrcParser {
  static final RegExp _tagRegex = RegExp(r'\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]');

  static List<LyricLine> parse(String raw) {
    final results = <LyricLine>[];
    for (final rawLine in raw.split(RegExp(r'\r?\n'))) {
      final matches = _tagRegex.allMatches(rawLine).toList();
      if (matches.isEmpty) continue;
      final text = rawLine.replaceAll(_tagRegex, '').trim();
      if (text.isEmpty) continue;

      for (final m in matches) {
        final min = int.tryParse(m.group(1) ?? '0') ?? 0;
        final sec = int.tryParse(m.group(2) ?? '0') ?? 0;
        final frac = m.group(3) ?? '0';
        final ms = frac.length == 3
            ? int.tryParse(frac) ?? 0
            : frac.length == 2
                ? (int.tryParse(frac) ?? 0) * 10
                : (int.tryParse(frac) ?? 0) * 100;
        results.add(
          LyricLine(
            timestamp: Duration(minutes: min, seconds: sec, milliseconds: ms),
            text: text,
          ),
        );
      }
    }
    results.sort((a, b) => a.timestamp.compareTo(b.timestamp));
    return results;
  }

  static int activeIndexAt(List<LyricLine> lines, Duration position) {
    var active = -1;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].timestamp <= position) {
        active = i;
      } else {
        break;
      }
    }
    return active;
  }
}

class LibrarySorting {
  static List<AudioTrack> sort(
    List<AudioTrack> tracks,
    SortField field,
    SortOrder order,
  ) {
    final copy = List<AudioTrack>.from(tracks);
    copy.sort((a, b) {
      final cmp = switch (field) {
        SortField.title => a.title.toLowerCase().compareTo(b.title.toLowerCase()),
        SortField.artist => a.artist.toLowerCase().compareTo(b.artist.toLowerCase()),
        SortField.album => a.album.toLowerCase().compareTo(b.album.toLowerCase()),
        SortField.duration => a.durationMs.compareTo(b.durationMs),
        SortField.dateAdded => a.addedAtMs.compareTo(b.addedAtMs),
        SortField.recentlyPlayed => (a.lastPlayedAtMs ?? 0).compareTo(b.lastPlayedAtMs ?? 0),
      };
      return order == SortOrder.ascending ? cmp : -cmp;
    });
    return copy;
  }

  static List<AudioTrack> search(List<AudioTrack> tracks, String query) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty) return tracks;
    return tracks.where((t) {
      return t.title.toLowerCase().contains(q) ||
          t.artist.toLowerCase().contains(q) ||
          t.album.toLowerCase().contains(q) ||
          t.genre.toLowerCase().contains(q);
    }).toList();
  }
}
