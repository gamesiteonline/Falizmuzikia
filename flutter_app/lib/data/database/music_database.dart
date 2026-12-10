import 'package:path/path.dart';
import 'package:sqflite/sqflite.dart';
import '../../domain/models/audio_track.dart';

class MusicDatabase {
  static final MusicDatabase instance = MusicDatabase._internal();
  MusicDatabase._internal();

  Database? _db;

  Future<Database> get database async {
    if (_db != null) return _db!;
    final dbPath = await getDatabasesPath();
    final path = join(dbPath, 'faliz_music.db');
    _db = await openDatabase(
      path,
      version: 2,
      onConfigure: (db) async {
        await db.execute('PRAGMA foreign_keys = ON');
      },
      onCreate: (db, version) async {
        await db.execute('''
          CREATE TABLE tracks (
            id TEXT PRIMARY KEY,
            uri TEXT NOT NULL,
            file_path TEXT NOT NULL UNIQUE,
            title TEXT NOT NULL,
            artist TEXT NOT NULL,
            album TEXT NOT NULL,
            genre TEXT NOT NULL,
            track_number INTEGER NOT NULL,
            duration_ms INTEGER NOT NULL,
            file_size INTEGER NOT NULL,
            folder_path TEXT NOT NULL,
            format TEXT NOT NULL,
            added_at_ms INTEGER NOT NULL,
            last_played_at_ms INTEGER,
            play_count INTEGER NOT NULL DEFAULT 0,
            is_favorite INTEGER NOT NULL DEFAULT 0,
            artwork_path TEXT,
            embedded_lyrics TEXT,
            lrc_path TEXT
          )
        ''');

        await db.execute('''
          CREATE TABLE playlists (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            created_at_ms INTEGER NOT NULL,
            updated_at_ms INTEGER NOT NULL,
            cover_image_path TEXT,
            last_played_at_ms INTEGER
          )
        ''');

        await db.execute('''
          CREATE TABLE playlist_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            playlist_id TEXT NOT NULL,
            track_id TEXT NOT NULL,
            position INTEGER NOT NULL,
            FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
            FOREIGN KEY (track_id) REFERENCES tracks(id) ON DELETE CASCADE
          )
        ''');

        await db.execute('''
          CREATE TABLE excluded_folders (
            folder_path TEXT PRIMARY KEY
          )
        ''');

        await db.execute('CREATE INDEX idx_tracks_artist ON tracks(artist)');
        await db.execute('CREATE INDEX idx_tracks_album ON tracks(album)');
        await db.execute('CREATE INDEX idx_tracks_folder ON tracks(folder_path)');
      },
      onUpgrade: (db, oldVersion, newVersion) async {
        if (oldVersion < 2) {
          await db.execute('ALTER TABLE playlists ADD COLUMN cover_image_path TEXT');
          await db.execute('ALTER TABLE playlists ADD COLUMN last_played_at_ms INTEGER');
        }
      },
    );
    return _db!;
  }

  Future<List<AudioTrack>> getAllTracks() async {
    final db = await database;
    final rows = await db.query('tracks', orderBy: 'title COLLATE NOCASE ASC');
    return rows.map(AudioTrack.fromMap).toList();
  }

  Future<void> upsertTracks(List<AudioTrack> tracks) async {
    if (tracks.isEmpty) return;
    final db = await database;
    final batch = db.batch();
    for (final track in tracks) {
      batch.insert(
        'tracks',
        track.toMap(),
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    }
    await batch.commit(noResult: true);
  }

  Future<void> deleteMissingTracks(Set<String> existingPaths) async {
    final db = await database;
    final rows = await db.query('tracks', columns: ['id', 'file_path']);
    final batch = db.batch();
    for (final row in rows) {
      final path = row['file_path'] as String;
      if (!existingPaths.contains(path)) {
        batch.delete('tracks', where: 'id = ?', whereArgs: [row['id']]);
      }
    }
    await batch.commit(noResult: true);
  }

  Future<void> recordPlay(String trackId) async {
    final db = await database;
    await db.rawUpdate(
      'UPDATE tracks SET play_count = play_count + 1, last_played_at_ms = ? WHERE id = ?',
      [DateTime.now().millisecondsSinceEpoch, trackId],
    );
  }

  Future<void> setFavorite(String trackId, bool isFavorite) async {
    final db = await database;
    await db.update(
      'tracks',
      {'is_favorite': isFavorite ? 1 : 0},
      where: 'id = ?',
      whereArgs: [trackId],
    );
  }

  Future<void> updateTrackLrcPath(String trackId, String lrcPath) async {
    final db = await database;
    await db.update(
      'tracks',
      {'lrc_path': lrcPath},
      where: 'id = ?',
      whereArgs: [trackId],
    );
  }

  Future<void> clearCachedArtworkPaths() async {
    final db = await database;
    await db.update('tracks', {'artwork_path': null});
  }

  Future<List<PlaylistModel>> getAllPlaylists() async {
    final db = await database;
    final pRows = await db.query('playlists', orderBy: 'created_at_ms DESC');
    final playlists = <PlaylistModel>[];
    for (final p in pRows) {
      final pid = p['id'] as String;
      final eRows = await db.query(
        'playlist_entries',
        where: 'playlist_id = ?',
        whereArgs: [pid],
        orderBy: 'position ASC',
      );
      playlists.add(
        PlaylistModel(
          id: pid,
          name: p['name'] as String,
          trackIds: eRows.map((e) => e['track_id'] as String).toList(),
          createdAtMs: p['created_at_ms'] as int,
          updatedAtMs: p['updated_at_ms'] as int,
          coverImagePath: p['cover_image_path'] as String?,
          lastPlayedAtMs: p['last_played_at_ms'] as int?,
        ),
      );
    }
    return playlists;
  }

  Future<void> savePlaylist(PlaylistModel playlist) async {
    final db = await database;
    await db.transaction((txn) async {
      await txn.insert(
        'playlists',
        {
          'id': playlist.id,
          'name': playlist.name,
          'created_at_ms': playlist.createdAtMs,
          'updated_at_ms': playlist.updatedAtMs,
          'cover_image_path': playlist.coverImagePath,
          'last_played_at_ms': playlist.lastPlayedAtMs,
        },
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
      await txn.delete('playlist_entries', where: 'playlist_id = ?', whereArgs: [playlist.id]);
      for (var i = 0; i < playlist.trackIds.length; i++) {
        await txn.insert('playlist_entries', {
          'playlist_id': playlist.id,
          'track_id': playlist.trackIds[i],
          'position': i,
        });
      }
    });
  }

  Future<void> deletePlaylist(String playlistId) async {
    final db = await database;
    await db.delete('playlists', where: 'id = ?', whereArgs: [playlistId]);
  }

  Future<List<String>> getExcludedFolders() async {
    final db = await database;
    final rows = await db.query('excluded_folders');
    return rows.map((r) => r['folder_path'] as String).toList();
  }

  Future<void> addExcludedFolder(String folderPath) async {
    final db = await database;
    await db.insert(
      'excluded_folders',
      {'folder_path': folderPath},
      conflictAlgorithm: ConflictAlgorithm.ignore,
    );
  }

  Future<void> removeExcludedFolder(String folderPath) async {
    final db = await database;
    await db.delete('excluded_folders', where: 'folder_path = ?', whereArgs: [folderPath]);
  }
}
