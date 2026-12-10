# Test Report — FALIZ MUSIC

## Environment Disclosure
This source package was authored inside an automated web runtime container that does **not** include the Flutter SDK, Dart SDK, Java JDK, or Android SDK. In strict accordance with verification integrity rules:
- **No unexecuted Flutter or Android tests are marked as passed.**
- **`FALIZ-MUSIC-release.apk` was not built inside the web container.**

## Included Automated Test Suites

| Suite | File | Scope | Container Execution Status |
| :--- | :--- | :--- | :--- |
| Unit Tests | `test/unit/music_logic_test.dart` | Library sorting (asc/desc), multi-field search, SQLite map roundtrip, `.lrc` timestamp parsing & active-line lookup, 8 EQ presets | **Not Executed** (Flutter SDK absent) |
| Widget Tests | `test/widget/app_navigation_test.dart` | `HomeScreen` branding & empty state, `PlaylistsScreen` Favorites & FAB, `SettingsScreen` About FALIZ MUSIC | **Not Executed** (Flutter SDK absent) |
| Integration Tests | `integration_test/playback_flow_test.dart` | App launch, 4-tab navigation, library/playlists/settings flow | **Not Executed** (Android device/emulator absent) |

## Reproducible Local Verification Procedure
1. Extract `FALIZ-MUSIC-source.zip` into a clean directory.
2. Run `flutter pub get && flutter analyze && flutter test`.
3. Connect a physical Android device (Android 8.0–15) with local MP3/FLAC/M4A audio files and run:
   - `flutter test integration_test/playback_flow_test.dart`
4. Verify physical hardware scenarios manually on device:
   - First-launch `READ_MEDIA_AUDIO` permission dialog, denial, and Settings recovery.
   - Background playback with screen locked & lock-screen notification controls.
   - Bluetooth/wired headset play/pause/skip and disconnect auto-pause (`becomingNoisy`).
   - Incoming phone call audio focus interruption and resume.
   - Hardware `AndroidEqualizer` band adjustments & Sleep Timer pause during screen lock.
