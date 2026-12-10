# Build Instructions — FALIZ MUSIC

## Prerequisites
- Flutter SDK `>= 3.22` (Dart `>= 3.4.0 < 4.0.0`)
- Android Studio / Android SDK Platform 35 + Build Tools 35
- Java JDK 17

## 1. Install Dependencies & Generate Adaptive Icons / Splash
```bash
flutter pub get
dart run flutter_launcher_icons
dart run flutter_native_splash:create
```

## 2. Static Analysis & Automated Tests
```bash
dart format .
flutter analyze
flutter test
```

## 3. Build Release APK
### Option A: Signed Release APK (Recommended for Distribution)
Create `android/key.properties`:
```properties
storePassword=YOUR_STORE_PASSWORD
keyPassword=YOUR_KEY_PASSWORD
keyAlias=YOUR_KEY_ALIAS
storeFile=/absolute/path/to/upload-keystore.jks
```
Then run:
```bash
flutter build apk --release
```
Output APK: `build/app/outputs/flutter-apk/app-release.apk` (rename to `FALIZ-MUSIC-release.apk`).

### Option B: Local Sideload Release Build (No Keystore File Present)
If `android/key.properties` is omitted, `android/app/build.gradle.kts` cleanly falls back to the Android debug signing configuration so you can test the release-minified APK on a personal device without fabricating production credentials.
