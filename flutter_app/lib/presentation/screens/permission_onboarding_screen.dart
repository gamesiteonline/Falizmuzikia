import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/liquid_glass_theme.dart';
import '../../logic/providers/music_providers.dart';
import '../../services/storage/permission_storage_service.dart';

class PermissionOnboardingScreen extends ConsumerStatefulWidget {
  final VoidCallback onGranted;

  const PermissionOnboardingScreen({super.key, required this.onGranted});

  @override
  ConsumerState<PermissionOnboardingScreen> createState() =>
      _PermissionOnboardingScreenState();
}

class _PermissionOnboardingScreenState
    extends ConsumerState<PermissionOnboardingScreen> {
  AudioPermissionState? _lastState;

  Future<void> _request() async {
    final permService = ref.read(permissionServiceProvider);
    final result = await permService.requestAudioPermission();
    setState(() => _lastState = result);
    if (result == AudioPermissionState.granted) {
      await ref.read(preferencesServiceProvider).setOnboardingDone(true);
      await ref.read(tracksProvider.notifier).rescanDevice();
      widget.onGranted();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: FalizColors.obsidian,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(24),
                child: Image.asset(
                  'assets/images/faliz_app_icon.jpg',
                  width: 96,
                  height: 96,
                  fit: BoxFit.cover,
                ),
              ),
              const SizedBox(height: 24),
              const Text(
                'Welcome to FALIZ MUSIC',
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 12),
              const LiquidGlassCard(
                child: Text(
                  'FALIZ MUSIC is 100% offline. To discover your local songs, albums, and embedded artwork via Android MediaStore, please grant read-only audio access. Your files are never uploaded or modified.',
                  style: TextStyle(height: 1.5, color: FalizColors.textSecondary),
                  textAlign: TextAlign.center,
                ),
              ),
              const SizedBox(height: 24),
              if (_lastState == AudioPermissionState.permanentlyDenied) ...[
                const Text(
                  'Audio permission was permanently denied. Open Android Settings to allow Media Audio access.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.amberAccent),
                ),
                const SizedBox(height: 12),
                FilledButton(
                  onPressed: () =>
                      ref.read(permissionServiceProvider).openSystemSettings(),
                  child: const Text('Open App Settings'),
                ),
              ] else
                FilledButton(
                  onPressed: _request,
                  child: const Text('Allow Local Audio Access'),
                ),
              const SizedBox(height: 12),
              TextButton(
                onPressed: widget.onGranted,
                child: const Text('Continue using folder picker instead'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
