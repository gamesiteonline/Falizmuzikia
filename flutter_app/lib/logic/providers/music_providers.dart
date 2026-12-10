import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../data/database/music_database.dart';
import '../../domain/models/audio_track.dart';
import '../../services/audio/equalizer_service.dart';
import '../../services/audio/faliz_audio_handler.dart';
import '../../services/library/music_library_service.dart';
import '../../services/storage/permission_storage_service.dart';
import '../../settings/preferences_service.dart';

final audioHandlerProvider = Provider<FalizAudioHandler>((ref) {
  throw UnimplementedError('audioHandlerProvider must be overridden in main.dart');
});

final preferencesServiceProvider = Provider((ref) => PreferencesService());
final permissionServiceProvider = Provider((ref) => PermissionStorageService());
final libraryServiceProvider = Provider((ref) => MusicLibraryService());

final equalizerServiceProvider = Provider<EqualizerService>((ref) {
  final handler = ref.watch(audioHandlerProvider);
  return EqualizerService(handler.androidEqualizer, handler.androidLoudnessEnhancer);
});

final accentThemeProvider = StateNotifierProvider<AccentThemeNotifier, FalizAccent>((ref) {
  return AccentThemeNotifier(ref.watch(preferencesServiceProvider));
});

final backdropModeProvider =
    StateNotifierProvider<BackdropModeNotifier, FalizBackdropMode>((ref) {
  return BackdropModeNotifier(ref.watch(preferencesServiceProvider));
});

final artworkGlowProvider = StateNotifierProvider<ArtworkGlowNotifier, bool>((ref) {
  return ArtworkGlowNotifier(ref.watch(preferencesServiceProvider));
});

final profileNameProvider = StateNotifierProvider<ProfileNameNotifier, String>((ref) {
  return ProfileNameNotifier(ref.watch(preferencesServiceProvider));
});

class ProfileNameNotifier extends StateNotifier<String> {
  final PreferencesService _prefs;
  ProfileNameNotifier(this._prefs) : super('Listener') {
    _load();
  }

  Future<void> _load() async {
    state = await _prefs.getProfileName();
  }

  Future<void> setName(String name) async {
    final cleaned = name.trim().isEmpty ? 'Listener' : name.trim();
    state = cleaned;
    await _prefs.setProfileName(cleaned);
  }
}

class AccentThemeNotifier extends StateNotifier<FalizAccent> {
  final PreferencesService _prefs;
  AccentThemeNotifier(this._prefs) : super(FalizAccent.violet) {
    _load();
  }

  Future<void> _load() async {
    state = await _prefs.getAccent();
  }

  Future<void> setAccent(FalizAccent accent) async {
    state = accent;
    await _prefs.setAccent(accent);
  }
}

class BackdropModeNotifier extends StateNotifier<FalizBackdropMode> {
  final PreferencesService _prefs;
  BackdropModeNotifier(this._prefs) : super(FalizBackdropMode.purpleGradient) {
    _load();
  }

  Future<void> _load() async {
    state = await _prefs.getBackdropMode();
  }

  Future<void> setMode(FalizBackdropMode mode) async {
    state = mode;
    await _prefs.setBackdropMode(mode);
  }
}

class ArtworkGlowNotifier extends StateNotifier<bool> {
  final PreferencesService _prefs;
  ArtworkGlowNotifier(this._prefs) : super(true) {
    _load();
  }

  Future<void> _load() async {
    state = await _prefs.getArtworkGlow();
  }

  Future<void> setEnabled(bool enabled) async {
    state = enabled;
    await _prefs.setArtworkGlow(enabled);
  }
}

final tracksProvider = StateNotifierProvider<TracksNotifier, AsyncValue<List<AudioTrack>>>((ref) {
  return TracksNotifier(
    ref.watch(libraryServiceProvider),
    ref.watch(preferencesServiceProvider),
  );
});

class TracksNotifier extends StateNotifier<AsyncValue<List<AudioTrack>>> {
  final MusicLibraryService _library;
  final PreferencesService _prefs;

  TracksNotifier(this._library, this._prefs) : super(const AsyncValue.loading()) {
    loadFromDb();
  }

  Future<void> loadFromDb() async {
    try {
      final list = await MusicDatabase.instance.getAllTracks();
      state = AsyncValue.data(list);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }

  Future<void> rescanDevice() async {
    state = const AsyncValue.loading();
    try {
      final folders = await _prefs.getCustomFolders();
      final excluded = await MusicDatabase.instance.getExcludedFolders();
      final tracks = await _library.scanLibrary(
        customFolders: folders,
        excludedFolders: excluded,
      );
      state = AsyncValue.data(tracks);
    } catch (e, st) {
      state = AsyncValue.error(e, st);
    }
  }

  Future<void> toggleFavorite(AudioTrack track) async {
    final nextFav = !track.isFavorite;
    await MusicDatabase.instance.setFavorite(track.id, nextFav);
    state.whenData((list) {
      state = AsyncValue.data(
        list.map((t) => t.id == track.id ? t.copyWith(isFavorite: nextFav) : t).toList(),
      );
    });
  }

  Future<void> attachLrc(String trackId, String lrcPath) async {
    await MusicDatabase.instance.updateTrackLrcPath(trackId, lrcPath);
    state.whenData((list) {
      state = AsyncValue.data(
        list.map((t) => t.id == trackId ? t.copyWith(lrcPath: lrcPath) : t).toList(),
      );
    });
  }
}

final playlistsProvider =
    StateNotifierProvider<PlaylistsNotifier, List<PlaylistModel>>((ref) {
  return PlaylistsNotifier();
});

class PlaylistsNotifier extends StateNotifier<List<PlaylistModel>> {
  PlaylistsNotifier() : super([]) {
    refresh();
  }

  Future<void> refresh() async {
    state = await MusicDatabase.instance.getAllPlaylists();
  }

  Future<void> create(String name) async {
    final now = DateTime.now().millisecondsSinceEpoch;
    final pl = PlaylistModel(
      id: now.toString(),
      name: name.trim().isEmpty ? 'Untitled Playlist' : name.trim(),
      trackIds: const [],
      createdAtMs: now,
      updatedAtMs: now,
    );
    await MusicDatabase.instance.savePlaylist(pl);
    await refresh();
  }

  Future<void> rename(PlaylistModel playlist, String newName) async {
    final updated = playlist.copyWith(
      name: newName.trim(),
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    await MusicDatabase.instance.savePlaylist(updated);
    await refresh();
  }

  Future<void> updateCover(PlaylistModel playlist, String? coverPath) async {
    final updated = PlaylistModel(
      id: playlist.id,
      name: playlist.name,
      trackIds: playlist.trackIds,
      createdAtMs: playlist.createdAtMs,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
      coverImagePath: coverPath,
      lastPlayedAtMs: playlist.lastPlayedAtMs,
    );
    await MusicDatabase.instance.savePlaylist(updated);
    await refresh();
  }

  Future<void> markPlayed(PlaylistModel playlist) async {
    final updated = playlist.copyWith(
      lastPlayedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    await MusicDatabase.instance.savePlaylist(updated);
    await refresh();
  }

  Future<void> delete(String id) async {
    await MusicDatabase.instance.deletePlaylist(id);
    await refresh();
  }

  Future<void> addTrack(PlaylistModel playlist, String trackId) async {
    final updated = playlist.copyWith(
      trackIds: [...playlist.trackIds, trackId],
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    await MusicDatabase.instance.savePlaylist(updated);
    await refresh();
  }

  Future<void> removeTrackAt(PlaylistModel playlist, int index) async {
    final next = List<String>.from(playlist.trackIds)..removeAt(index);
    final updated = playlist.copyWith(
      trackIds: next,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    await MusicDatabase.instance.savePlaylist(updated);
    await refresh();
  }

  Future<void> reorderTrack(PlaylistModel playlist, int oldIndex, int newIndex) async {
    final next = List<String>.from(playlist.trackIds);
    final item = next.removeAt(oldIndex);
    next.insert(newIndex, item);
    final updated = playlist.copyWith(
      trackIds: next,
      updatedAtMs: DateTime.now().millisecondsSinceEpoch,
    );
    await MusicDatabase.instance.savePlaylist(updated);
    await refresh();
  }
}

final sleepTimerProvider = StateNotifierProvider<SleepTimerNotifier, Duration?>((ref) {
  return SleepTimerNotifier(ref.watch(audioHandlerProvider));
});

class SleepTimerNotifier extends StateNotifier<Duration?> {
  final FalizAudioHandler _handler;
  Timer? _ticker;
  DateTime? _expiresAt;

  SleepTimerNotifier(this._handler) : super(null);

  void start(Duration duration) {
    _ticker?.cancel();
    _expiresAt = DateTime.now().add(duration);
    state = duration;

    _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
      if (_expiresAt == null) return;
      final remaining = _expiresAt!.difference(DateTime.now());
      if (remaining <= Duration.zero) {
        _ticker?.cancel();
        _expiresAt = null;
        state = null;
        _handler.pause();
      } else {
        state = remaining;
      }
    });
  }

  void cancel() {
    _ticker?.cancel();
    _expiresAt = null;
    state = null;
  }

  @override
  void dispose() {
    _ticker?.cancel();
    super.dispose();
  }
}
