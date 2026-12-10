import 'package:shared_preferences/shared_preferences.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../domain/models/audio_track.dart';

class PreferencesService {
  static const _kAccentKey = 'faliz_accent';
  static const _kBackdropKey = 'faliz_backdrop';
  static const _kArtworkGlowKey = 'faliz_artwork_glow';
  static const _kGaplessKey = 'faliz_gapless';
  static const _kCrossfadeKey = 'faliz_crossfade_sec';
  static const _kSpeedKey = 'faliz_playback_speed';
  static const _kDefaultShuffleKey = 'faliz_default_shuffle';
  static const _kDefaultRepeatKey = 'faliz_default_repeat';
  static const _kEqEnabledKey = 'faliz_eq_enabled';
  static const _kEqPresetKey = 'faliz_eq_preset';
  static const _kEqBandsKey = 'faliz_eq_bands';
  static const _kBassBoostKey = 'faliz_bass_boost';
  static const _kVirtualizerKey = 'faliz_virtualizer';
  static const _kOnboardingDoneKey = 'faliz_onboarding_done';
  static const _kCustomFoldersKey = 'faliz_custom_folders';
  static const _kProfileNameKey = 'faliz_profile_name';

  Future<String> getProfileName() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_kProfileNameKey) ?? 'Listener';
  }

  Future<void> setProfileName(String name) async {
    final prefs = await SharedPreferences.getInstance();
    final cleaned = name.trim().isEmpty ? 'Listener' : name.trim();
    await prefs.setString(_kProfileNameKey, cleaned);
  }

  Future<FalizAccent> getAccent() async {
    final prefs = await SharedPreferences.getInstance();
    final idx = prefs.getInt(_kAccentKey) ?? 0;
    return FalizAccent.values[idx.clamp(0, FalizAccent.values.length - 1)];
  }

  Future<void> setAccent(FalizAccent accent) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(_kAccentKey, accent.index);
  }

  Future<FalizBackdropMode> getBackdropMode() async {
    final prefs = await SharedPreferences.getInstance();
    final idx = prefs.getInt(_kBackdropKey) ?? 0;
    return FalizBackdropMode.values[idx.clamp(0, FalizBackdropMode.values.length - 1)];
  }

  Future<void> setBackdropMode(FalizBackdropMode mode) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(_kBackdropKey, mode.index);
  }

  Future<bool> getArtworkGlow() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_kArtworkGlowKey) ?? true;
  }

  Future<void> setArtworkGlow(bool enabled) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_kArtworkGlowKey, enabled);
  }

  Future<bool> getGapless() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_kGaplessKey) ?? true;
  }

  Future<void> setGapless(bool enabled) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_kGaplessKey, enabled);
  }

  Future<int> getCrossfadeSeconds() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getInt(_kCrossfadeKey) ?? 0;
  }

  Future<void> setCrossfadeSeconds(int seconds) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(_kCrossfadeKey, seconds.clamp(0, 12));
  }

  Future<double> getPlaybackSpeed() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getDouble(_kSpeedKey) ?? 1.0;
  }

  Future<void> setPlaybackSpeed(double speed) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setDouble(_kSpeedKey, speed.clamp(0.5, 2.0));
  }

  Future<bool> getDefaultShuffle() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_kDefaultShuffleKey) ?? false;
  }

  Future<void> setDefaultShuffle(bool enabled) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_kDefaultShuffleKey, enabled);
  }

  Future<RepeatMode> getDefaultRepeat() async {
    final prefs = await SharedPreferences.getInstance();
    final idx = prefs.getInt(_kDefaultRepeatKey) ?? 0;
    return RepeatMode.values[idx.clamp(0, RepeatMode.values.length - 1)];
  }

  Future<void> setDefaultRepeat(RepeatMode mode) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(_kDefaultRepeatKey, mode.index);
  }

  Future<bool> getOnboardingDone() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_kOnboardingDoneKey) ?? false;
  }

  Future<void> setOnboardingDone(bool done) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_kOnboardingDoneKey, done);
  }

  Future<List<String>> getCustomFolders() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getStringList(_kCustomFoldersKey) ?? [];
  }

  Future<void> addCustomFolder(String path) async {
    final prefs = await SharedPreferences.getInstance();
    final current = prefs.getStringList(_kCustomFoldersKey) ?? [];
    if (!current.contains(path)) {
      await prefs.setStringList(_kCustomFoldersKey, [...current, path]);
    }
  }

  Future<Map<String, dynamic>> loadEqualizerConfig() async {
    final prefs = await SharedPreferences.getInstance();
    final rawBands = prefs.getStringList(_kEqBandsKey);
    final bands = rawBands?.map((e) => double.tryParse(e) ?? 0.0).toList();
    return {
      'enabled': prefs.getBool(_kEqEnabledKey) ?? true,
      'preset': prefs.getString(_kEqPresetKey) ?? 'Normal',
      'bands': bands,
      'bassBoost': prefs.getDouble(_kBassBoostKey) ?? 0.0,
      'virtualizer': prefs.getDouble(_kVirtualizerKey) ?? 0.0,
    };
  }

  Future<void> saveEqualizerConfig({
    required bool enabled,
    required String preset,
    required List<double> bands,
    required double bassBoost,
    required double virtualizer,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_kEqEnabledKey, enabled);
    await prefs.setString(_kEqPresetKey, preset);
    await prefs.setStringList(
      _kEqBandsKey,
      bands.map((b) => b.toStringAsFixed(2)).toList(),
    );
    await prefs.setDouble(_kBassBoostKey, bassBoost);
    await prefs.setDouble(_kVirtualizerKey, virtualizer);
  }
}
