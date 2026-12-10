import 'package:flutter_test/flutter_test.dart';
import 'package:faliz_music/domain/models/audio_track.dart';
import 'package:faliz_music/services/audio/equalizer_service.dart';

void main() {
  final sampleTracks = [
    const AudioTrack(
      id: '1',
      uri: 'file:///music/zeta.mp3',
      filePath: '/music/zeta.mp3',
      title: 'Zeta Drift',
      artist: 'Aria Sol',
      album: 'Glass Horizon',
      genre: 'Ambient',
      trackNumber: 2,
      durationMs: 210000,
      fileSize: 4200000,
      folderPath: '/music',
      format: 'MP3',
      addedAtMs: 1000,
      lastPlayedAtMs: 5000,
      playCount: 4,
      isFavorite: true,
    ),
    const AudioTrack(
      id: '2',
      uri: 'file:///music/alpha.flac',
      filePath: '/music/alpha.flac',
      title: 'Alpha Pulse',
      artist: 'Kieran Vance',
      album: 'Obsidian',
      genre: 'Electronic',
      trackNumber: 1,
      durationMs: 185000,
      fileSize: 24200000,
      folderPath: '/music',
      format: 'FLAC',
      addedAtMs: 2000,
      lastPlayedAtMs: 3000,
      playCount: 1,
      isFavorite: false,
    ),
  ];

  test('LibrarySorting sorts ascending and descending by title and duration', () {
    final byTitleAsc = LibrarySorting.sort(sampleTracks, SortField.title, SortOrder.ascending);
    expect(byTitleAsc.first.id, '2');

    final byDurDesc = LibrarySorting.sort(sampleTracks, SortField.duration, SortOrder.descending);
    expect(byDurDesc.first.id, '1');
  });

  test('LibrarySorting searches across title, artist, album, and genre', () {
    expect(LibrarySorting.search(sampleTracks, 'obsidian').length, 1);
    expect(LibrarySorting.search(sampleTracks, 'aria').first.id, '1');
    expect(LibrarySorting.search(sampleTracks, 'nonexistent'), isEmpty);
  });

  test('AudioTrack roundtrips toMap and fromMap cleanly', () {
    final original = sampleTracks.first;
    final restored = AudioTrack.fromMap(original.toMap());
    expect(restored.id, original.id);
    expect(restored.title, original.title);
    expect(restored.isFavorite, original.isFavorite);
    expect(restored.playCount, original.playCount);
  });

  test('LrcParser parses timestamps and resolves active line index', () {
    const raw = '''
[00:10.50]First luminous line
[00:25.00]Second acoustic line
[00:40.250]Third closing line
''';
    final lines = LrcParser.parse(raw);
    expect(lines.length, 3);
    expect(lines.first.text, 'First luminous line');
    expect(LrcParser.activeIndexAt(lines, const Duration(seconds: 5)), -1);
    expect(LrcParser.activeIndexAt(lines, const Duration(seconds: 15)), 0);
    expect(LrcParser.activeIndexAt(lines, const Duration(seconds: 26)), 1);
    expect(LrcParser.activeIndexAt(lines, const Duration(seconds: 45)), 2);
  });

  test('EqualizerService defines all 8 required presets', () {
    final names = EqualizerService.presets.map((p) => p.name).toList();
    expect(
      names,
      containsAll(['Normal', 'Rock', 'Pop', 'Jazz', 'Classical', 'Dance', 'Bass', 'Vocal']),
    );
  });
}
