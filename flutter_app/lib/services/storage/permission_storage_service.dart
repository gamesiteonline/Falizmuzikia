import 'dart:io';
import 'package:file_picker/file_picker.dart';
import 'package:permission_handler/permission_handler.dart';

enum AudioPermissionState {
  granted,
  denied,
  permanentlyDenied,
}

class PermissionStorageService {
  Future<AudioPermissionState> checkAudioPermission() async {
    if (!Platform.isAndroid) return AudioPermissionState.granted;

    final audioStatus = await Permission.audio.status;
    if (audioStatus.isGranted) return AudioPermissionState.granted;

    final storageStatus = await Permission.storage.status;
    if (storageStatus.isGranted) return AudioPermissionState.granted;

    if (audioStatus.isPermanentlyDenied || storageStatus.isPermanentlyDenied) {
      return AudioPermissionState.permanentlyDenied;
    }
    return AudioPermissionState.denied;
  }

  Future<AudioPermissionState> requestAudioPermission() async {
    if (!Platform.isAndroid) return AudioPermissionState.granted;

    // Android 13+ uses READ_MEDIA_AUDIO via Permission.audio; older Android uses Permission.storage
    var status = await Permission.audio.request();
    if (!status.isGranted) {
      final legacy = await Permission.storage.request();
      if (legacy.isGranted) return AudioPermissionState.granted;
      if (status.isPermanentlyDenied || legacy.isPermanentlyDenied) {
        return AudioPermissionState.permanentlyDenied;
      }
      return AudioPermissionState.denied;
    }

    // Request notification permission on Android 13+ for persistent media controls
    await Permission.notification.request();
    return AudioPermissionState.granted;
  }

  Future<bool> openSystemSettings() => openAppSettings();

  /// Uses Storage Access Framework / directory picker so users can manually choose folders.
  Future<String?> pickMusicDirectory() async {
    return FilePicker.platform.getDirectoryPath(
      dialogTitle: 'Select Music Folder for FALIZ MUSIC',
    );
  }

  Future<String?> pickLyricsFile() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['lrc', 'txt'],
    );
    return result?.files.single.path;
  }
}
