# FALIZ MUSIC

**100% Offline Local Android Music Player**
- **Package Name:** `com.gamesiteonline.falizmusic`
- **Developer:** Fahad Mohamed
- **Company:** GameSiteOnline
- **Version:** `1.0.0+1`
- **Design Language:** Premium Dark Liquid Glass (Obsidian `#08090D`, translucent blur cards, Violet `#7C5CFF` & Electric Blue `#3B82F6` accents)

## Architecture
The codebase is cleanly separated into 8 focused layers inside `lib/`:
1. **Presentation Layer** (`lib/presentation/`): Material 3 custom Liquid Glass screens (`HomeScreen`, `LibraryScreen`, `PlaylistsScreen`, `NowPlayingScreen`, `EqualizerScreen`, `SettingsScreen`, `PermissionOnboardingScreen`, `MiniPlayer`).
2. **Business Logic Layer** (`lib/logic/providers/`): Riverpod `StateNotifier`s coordinating library indexing, playlists, sleep timer, and theme preferences.
3. **Audio Playback Service** (`lib/services/audio/`): `just_audio` pipeline with `AndroidEqualizer` and `AndroidLoudnessEnhancer`, resilient error recovery, shuffle/repeat, and speed control.
4. **Music Library Service** (`lib/services/library/`): `on_audio_query` MediaStore scanner + Storage Access Framework folder walker + `audio_metadata_reader` tag/artwork/lyrics extractor + local `.lrc` matcher.
5. **Storage & Permission Service** (`lib/services/storage/`): Scoped storage runtime permissions (`READ_MEDIA_AUDIO` on Android 13+, `READ_EXTERNAL_STORAGE` on <=12), permanent denial settings redirect, SAF folder & lyrics picker.
6. **Database Layer** (`lib/data/database/`): Persistent SQLite (`sqflite`) tables for tracks, playlists, ordered playlist entries, play counts, timestamps, and excluded folders.
7. **Settings & Preferences** (`lib/settings/`): `SharedPreferences` persistence for accent lighting, gapless playback, crossfade, playback speed, and EQ curves.
8. **Background Audio Integration** (`lib/services/audio/faliz_audio_handler.dart` & `AndroidManifest.xml`): `audio_service` `BaseAudioHandler` + `audio_session` interruption/headphone handling + `mediaPlayback` foreground service & lock-screen/Bluetooth media buttons.
