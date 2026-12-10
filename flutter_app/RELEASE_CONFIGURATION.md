# Release Configuration — FALIZ MUSIC

- **Application Name:** FALIZ MUSIC
- **Application ID / Package:** `com.gamesiteonline.falizmusic`
- **Version:** `1.0.0` (`versionCode: 1`)
- **Min SDK:** 23 (Android 6.0)
- **Target / Compile SDK:** 35 (Android 15)
- **Minification & Resource Shrinking:** Enabled in `release` build type (`proguard-rules.pro` preserves `audio_service`, `just_audio`, and `on_audio_query`).
- **Signing Policy:** Reads `android/key.properties` when provided locally. No production keystore or fabricated credentials are committed to source control.
