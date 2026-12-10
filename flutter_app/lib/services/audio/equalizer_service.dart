import 'dart:io';
import 'package:just_audio/just_audio.dart';

class EqPresetDefinition {
  final String name;
  final List<double> normalizedOffsets; // -1.0 to +1.0 mapped across device bands

  const EqPresetDefinition(this.name, this.normalizedOffsets);
}

class EqualizerBandInfo {
  final int index;
  final double centerFrequencyHz;
  final double minDecibels;
  final double maxDecibels;
  final double gain;

  const EqualizerBandInfo({
    required this.index,
    required this.centerFrequencyHz,
    required this.minDecibels,
    required this.maxDecibels,
    required this.gain,
  });
}

class EqualizerService {
  static const List<EqPresetDefinition> presets = [
    EqPresetDefinition('Normal', [0.0, 0.0, 0.0, 0.0, 0.0]),
    EqPresetDefinition('Rock', [0.45, 0.25, -0.15, 0.35, 0.55]),
    EqPresetDefinition('Pop', [-0.15, 0.25, 0.45, 0.25, -0.15]),
    EqPresetDefinition('Jazz', [0.35, 0.20, -0.20, 0.25, 0.45]),
    EqPresetDefinition('Classical', [0.45, 0.25, -0.10, 0.25, 0.45]),
    EqPresetDefinition('Dance', [0.55, 0.35, 0.0, 0.25, 0.45]),
    EqPresetDefinition('Bass', [0.80, 0.50, 0.0, -0.15, 0.0]),
    EqPresetDefinition('Vocal', [-0.25, 0.0, 0.50, 0.50, 0.15]),
  ];

  final AndroidEqualizer _equalizer;
  final AndroidLoudnessEnhancer _loudness;

  EqualizerService(this._equalizer, this._loudness);

  Future<bool> isEqualizerSupported() async {
    if (!Platform.isAndroid) return false;
    try {
      final params = await _equalizer.parameters;
      return params.bands.isNotEmpty;
    } catch (_) {
      return false;
    }
  }

  Future<List<EqualizerBandInfo>> readBands() async {
    if (!Platform.isAndroid) return [];
    final params = await _equalizer.parameters;
    return params.bands
        .map(
          (b) => EqualizerBandInfo(
            index: b.index,
            centerFrequencyHz: b.centerFrequency,
            minDecibels: params.minDecibels,
            maxDecibels: params.maxDecibels,
            gain: b.gain,
          ),
        )
        .toList();
  }

  Future<void> setEnabled(bool enabled) async {
    if (!Platform.isAndroid) return;
    await _equalizer.setEnabled(enabled);
    await _loudness.setEnabled(enabled);
  }

  Future<void> setBandGain(int index, double gain) async {
    if (!Platform.isAndroid) return;
    final params = await _equalizer.parameters;
    if (index >= 0 && index < params.bands.length) {
      await params.bands[index].setGain(
        gain.clamp(params.minDecibels, params.maxDecibels),
      );
    }
  }

  Future<void> setBassBoostNormalized(double amount) async {
    if (!Platform.isAndroid) return;
    // Maps 0..1 to 0..10 dB target gain on AndroidLoudnessEnhancer
    await _loudness.setTargetGain(amount.clamp(0.0, 1.0) * 10.0);
  }

  Future<void> applyPreset(EqPresetDefinition preset) async {
    if (!Platform.isAndroid) return;
    final params = await _equalizer.parameters;
    final maxRange = params.maxDecibels.abs().clamp(6.0, 15.0);
    for (var i = 0; i < params.bands.length; i++) {
      final norm = i < preset.normalizedOffsets.length
          ? preset.normalizedOffsets[i]
          : preset.normalizedOffsets.last;
      final gain = (norm * maxRange).clamp(params.minDecibels, params.maxDecibels);
      await params.bands[i].setGain(gain);
    }
  }
}
