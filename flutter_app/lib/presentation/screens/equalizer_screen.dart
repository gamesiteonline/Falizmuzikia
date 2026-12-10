import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../logic/providers/music_providers.dart';
import '../../services/audio/equalizer_service.dart';

class EqualizerScreen extends ConsumerStatefulWidget {
  const EqualizerScreen({super.key});

  @override
  ConsumerState<EqualizerScreen> createState() => _EqualizerScreenState();
}

class _EqualizerScreenState extends ConsumerState<EqualizerScreen> {
  bool _loading = true;
  bool _supported = false;
  bool _enabled = true;
  String _selectedPreset = 'Normal';
  double _bassBoost = 0.0;
  List<EqualizerBandInfo> _bands = [];

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    final eq = ref.read(equalizerServiceProvider);
    final prefs = ref.read(preferencesServiceProvider);
    final supported = await eq.isEqualizerSupported();
    final saved = await prefs.loadEqualizerConfig();
    final bands = supported ? await eq.readBands() : <EqualizerBandInfo>[];

    if (mounted) {
      setState(() {
        _supported = supported;
        _enabled = (saved['enabled'] as bool?) ?? true;
        _selectedPreset = (saved['preset'] as String?) ?? 'Normal';
        _bassBoost = (saved['bassBoost'] as double?) ?? 0.0;
        _bands = bands;
        _loading = false;
      });
    }
  }

  Future<void> _persist() async {
    await ref.read(preferencesServiceProvider).saveEqualizerConfig(
          enabled: _enabled,
          preset: _selectedPreset,
          bands: _bands.map((b) => b.gain).toList(),
          bassBoost: _bassBoost,
          virtualizer: 0.0,
        );
  }

  @override
  Widget build(BuildContext context) {
    final eq = ref.read(equalizerServiceProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Equalizer & Audio Effects'),
        actions: [
          TextButton(
            onPressed: !_supported
                ? null
                : () async {
                    await eq.applyPreset(EqualizerService.presets.first);
                    await eq.setBassBoostNormalized(0);
                    final refreshed = await eq.readBands();
                    setState(() {
                      _selectedPreset = 'Normal';
                      _bassBoost = 0;
                      _bands = refreshed;
                    });
                    await _persist();
                  },
            child: const Text('Reset'),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : !_supported
              ? const Padding(
                  padding: EdgeInsets.all(24),
                  child: LiquidGlassCard(
                    child: Text(
                      'Hardware audio effects (AndroidEqualizer) are unavailable on this device or platform. Controls are disabled gracefully.',
                    ),
                  ),
                )
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    SwitchListTile(
                      title: const Text('Enable Audio Equalizer'),
                      value: _enabled,
                      onChanged: (val) async {
                        await eq.setEnabled(val);
                        setState(() => _enabled = val);
                        await _persist();
                      },
                    ),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: EqualizerService.presets.map((preset) {
                        return ChoiceChip(
                          label: Text(preset.name),
                          selected: _selectedPreset == preset.name,
                          onSelected: !_enabled
                              ? null
                              : (_) async {
                                  await eq.applyPreset(preset);
                                  final refreshed = await eq.readBands();
                                  setState(() {
                                    _selectedPreset = preset.name;
                                    _bands = refreshed;
                                  });
                                  await _persist();
                                },
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 18),
                    ..._bands.map((band) {
                      final hzLabel = band.centerFrequencyHz >= 1000
                          ? '${(band.centerFrequencyHz / 1000).toStringAsFixed(1)} kHz'
                          : '${band.centerFrequencyHz.round()} Hz';
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('$hzLabel (${band.gain.toStringAsFixed(1)} dB)'),
                          Slider(
                            value: band.gain.clamp(band.minDecibels, band.maxDecibels),
                            min: band.minDecibels,
                            max: band.maxDecibels,
                            onChanged: !_enabled
                                ? null
                                : (val) async {
                                    await eq.setBandGain(band.index, val);
                                    final refreshed = await eq.readBands();
                                    setState(() {
                                      _selectedPreset = 'Custom';
                                      _bands = refreshed;
                                    });
                                    await _persist();
                                  },
                          ),
                        ],
                      );
                    }),
                    const SizedBox(height: 12),
                    Text('Bass Boost (Loudness Enhancer): ${(_bassBoost * 100).round()}%'),
                    Slider(
                      value: _bassBoost,
                      min: 0,
                      max: 1,
                      onChanged: !_enabled
                          ? null
                          : (val) async {
                              await eq.setBassBoostNormalized(val);
                              setState(() => _bassBoost = val);
                              await _persist();
                            },
                    ),
                  ],
                ),
    );
  }
}
