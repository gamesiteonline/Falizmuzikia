import 'dart:async';
import 'dart:io';
import 'package:audio_service/audio_service.dart';
import 'package:audio_session/audio_session.dart';
import 'package:just_audio/just_audio.dart';
import '../../data/database/music_database.dart';
import '../../domain/models/audio_track.dart';

class FalizAudioHandler extends BaseAudioHandler with QueueHandler, SeekHandler {
  final AndroidEqualizer androidEqualizer = AndroidEqualizer();
  final AndroidLoudnessEnhancer androidLoudnessEnhancer = AndroidLoudnessEnhancer();

  late final AudioPlayer _player;
  final List<AudioTrack> _queueTracks = [];
  int _currentIndex = -1;
  bool _shuffle = false;
  RepeatMode _repeatMode = RepeatMode.off;

  final StreamController<String> _errorController = StreamController<String>.broadcast();
  Stream<String> get errorStream => _errorController.stream;

  final StreamController<AudioTrack?> _trackController = StreamController<AudioTrack?>.broadcast();
  Stream<AudioTrack?> get currentTrackStream => _trackController.stream;

  AudioPlayer get player => _player;
  List<AudioTrack> get queueTracks => List.unmodifiable(_queueTracks);
  int get currentIndex => _currentIndex;
  bool get shuffleEnabled => _shuffle;
  RepeatMode get repeatMode => _repeatMode;
  AudioTrack? get currentTrack =>
      (_currentIndex >= 0 && _currentIndex < _queueTracks.length)
          ? _queueTracks[_currentIndex]
          : null;

  FalizAudioHandler() {
    _player = AudioPlayer(
      audioPipeline: AudioPipeline(
        androidAudioEffects: [
          androidEqualizer,
          androidLoudnessEnhancer,
        ],
      ),
    );
    _initAudioSession();
    _bindPlayerStreams();
  }

  Future<void> _initAudioSession() async {
    final session = await AudioSession.instance;
    await session.configure(const AudioSessionConfiguration.music());

    // Pause when wired or Bluetooth headphones disconnect
    session.becomingNoisyEventStream.listen((_) {
      pause();
    });

    // Handle phone calls & transient ducking interruptions
    session.interruptionEventStream.listen((event) {
      if (event.begin) {
        switch (event.type) {
          case AudioInterruptionType.duck:
            _player.setVolume(0.35);
          case AudioInterruptionType.pause:
          case AudioInterruptionType.unknown:
            pause();
        }
      } else {
        switch (event.type) {
          case AudioInterruptionType.duck:
            _player.setVolume(1.0);
          case AudioInterruptionType.pause:
            play();
          case AudioInterruptionType.unknown:
            break;
        }
      }
    });
  }

  void _bindPlayerStreams() {
    _player.playbackEventStream.listen(
      (event) {
        playbackState.add(
          playbackState.value.copyWith(
            controls: [
              MediaControl.skipToPrevious,
              if (_player.playing) MediaControl.pause else MediaControl.play,
              MediaControl.skipToNext,
              MediaControl.stop,
            ],
            systemActions: const {
              MediaAction.seek,
              MediaAction.seekForward,
              MediaAction.seekBackward,
            },
            androidCompactActionIndices: const [0, 1, 2],
            processingState: const {
              ProcessingState.idle: AudioProcessingState.idle,
              ProcessingState.loading: AudioProcessingState.loading,
              ProcessingState.buffering: AudioProcessingState.buffering,
              ProcessingState.ready: AudioProcessingState.ready,
              ProcessingState.completed: AudioProcessingState.completed,
            }[_player.processingState]!,
            playing: _player.playing,
            updatePosition: _player.position,
            bufferedPosition: _player.bufferedPosition,
            speed: _player.speed,
            queueIndex: _currentIndex >= 0 ? _currentIndex : null,
          ),
        );
      },
      onError: (Object error, StackTrace stack) {
        _errorController.add('Audio decoder error: $error');
        skipToNext();
      },
    );

    _player.processingStateStream.listen((state) {
      if (state == ProcessingState.completed) {
        _handleTrackCompleted();
      }
    });
  }

  Future<void> playQueue(List<AudioTrack> tracks, int startIndex) async {
    if (tracks.isEmpty) return;
    _queueTracks
      ..clear()
      ..addAll(tracks);

    queue.add(_queueTracks.map(_toMediaItem).toList());
    await _loadAndPlayIndex(startIndex.clamp(0, _queueTracks.length - 1));
  }

  Future<void> _loadAndPlayIndex(int index) async {
    if (index < 0 || index >= _queueTracks.length) return;
    _currentIndex = index;
    final track = _queueTracks[index];
    _trackController.add(track);
    mediaItem.add(_toMediaItem(track));

    try {
      final file = File(track.filePath);
      if (!await file.exists()) {
        _errorController.add('Missing audio file: ${track.title}');
        if (_queueTracks.length > 1) {
          await skipToNext();
        }
        return;
      }
      await _player.setAudioSource(AudioSource.file(track.filePath));
      await _player.play();
      await MusicDatabase.instance.recordPlay(track.id);
    } catch (e) {
      _errorController.add('Could not decode "${track.title}": $e');
      if (_queueTracks.length > 1) {
        await skipToNext();
      }
    }
  }

  void _handleTrackCompleted() {
    if (_repeatMode == RepeatMode.one) {
      seek(Duration.zero);
      play();
      return;
    }
    if (_currentIndex + 1 < _queueTracks.length || _repeatMode == RepeatMode.all || _shuffle) {
      skipToNext();
    } else {
      pause();
    }
  }

  MediaItem _toMediaItem(AudioTrack t) => MediaItem(
        id: t.id,
        title: t.title,
        artist: t.artist,
        album: t.album,
        duration: Duration(milliseconds: t.durationMs),
        artUri: t.artworkPath != null ? Uri.file(t.artworkPath!) : null,
      );

  @override
  Future<void> play() => _player.play();

  @override
  Future<void> pause() => _player.pause();

  @override
  Future<void> seek(Duration position) => _player.seek(position);

  @override
  Future<void> skipToNext() async {
    if (_queueTracks.isEmpty) return;
    if (_shuffle && _queueTracks.length > 1) {
      final next = (DateTime.now().microsecondsSinceEpoch % _queueTracks.length);
      await _loadAndPlayIndex(next == _currentIndex ? (next + 1) % _queueTracks.length : next);
      return;
    }
    final nextIdx = _currentIndex + 1;
    if (nextIdx < _queueTracks.length) {
      await _loadAndPlayIndex(nextIdx);
    } else if (_repeatMode == RepeatMode.all) {
      await _loadAndPlayIndex(0);
    }
  }

  @override
  Future<void> skipToPrevious() async {
    if (_queueTracks.isEmpty) return;
    if (_player.position.inSeconds > 4) {
      await seek(Duration.zero);
      return;
    }
    final prevIdx = _currentIndex > 0 ? _currentIndex - 1 : _queueTracks.length - 1;
    await _loadAndPlayIndex(prevIdx);
  }

  @override
  Future<void> stop() async {
    await _player.stop();
    await super.stop();
  }

  Future<void> setSpeedValue(double speed) => _player.setSpeed(speed.clamp(0.5, 2.0));

  Future<void> setVolumeValue(double volume) => _player.setVolume(volume.clamp(0.0, 1.0));

  void setShuffleEnabled(bool enabled) => _shuffle = enabled;

  void setRepeatModeValue(RepeatMode mode) => _repeatMode = mode;

  void playNext(AudioTrack track) {
    if (_queueTracks.isEmpty || _currentIndex < 0) {
      playQueue([track], 0);
      return;
    }
    _queueTracks.insert(_currentIndex + 1, track);
    queue.add(_queueTracks.map(_toMediaItem).toList());
  }

  void addToQueue(AudioTrack track) {
    if (_queueTracks.isEmpty) {
      playQueue([track], 0);
      return;
    }
    _queueTracks.add(track);
    queue.add(_queueTracks.map(_toMediaItem).toList());
  }

  Future<void> disposeHandler() async {
    await _player.dispose();
    await _errorController.close();
    await _trackController.close();
  }
}
