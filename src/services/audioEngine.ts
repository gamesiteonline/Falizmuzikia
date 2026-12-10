import type { EqSettings, Track } from '../types/music';

const BAND_FREQUENCIES = [60, 230, 910, 3600, 14000];

export interface AudioEngineCallbacks {
  onTimeUpdate: (currentTime: number, duration: number) => void;
  onTrackEnded: () => void;
  onPlayStateChange: (isPlaying: boolean) => void;
  onError: (message: string) => void;
  onMediaNext: () => void;
  onMediaPrevious: () => void;
}

export class FalizAudioEngine {
  private audio: HTMLAudioElement;
  private audioCtx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private bassFilter: BiquadFilterNode | null = null;
  private splitter: ChannelSplitterNode | null = null;
  private merger: ChannelMergerNode | null = null;
  private leftGain: GainNode | null = null;
  private rightGain: GainNode | null = null;
  private crossLeftToRight: GainNode | null = null;
  private crossRightToLeft: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private activeObjectUrl: string | null = null;
  private callbacks: AudioEngineCallbacks;
  private eqSettings: EqSettings;

  constructor(callbacks: AudioEngineCallbacks, initialEq: EqSettings) {
    this.callbacks = callbacks;
    this.eqSettings = initialEq;
    this.audio = new Audio();
    this.audio.preload = 'auto';
    this.audio.crossOrigin = 'anonymous';

    this.audio.addEventListener('timeupdate', () => {
      const duration = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
      this.callbacks.onTimeUpdate(this.audio.currentTime, duration);
    });

    this.audio.addEventListener('ended', () => {
      this.callbacks.onTrackEnded();
    });

    this.audio.addEventListener('play', () => {
      this.callbacks.onPlayStateChange(true);
    });

    this.audio.addEventListener('pause', () => {
      this.callbacks.onPlayStateChange(false);
    });

    this.audio.addEventListener('error', () => {
      this.callbacks.onPlayStateChange(false);
      this.callbacks.onError('Unable to decode or read this audio file. Skipping safely.');
    });

    this.setupMediaSession();
  }

  private ensureWebAudioGraph(): void {
    if (this.audioCtx) {
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.audioCtx = new AudioCtx();
    this.sourceNode = this.audioCtx.createMediaElementSource(this.audio);

    this.bassFilter = this.audioCtx.createBiquadFilter();
    this.bassFilter.type = 'lowshelf';
    this.bassFilter.frequency.value = 85;
    this.bassFilter.gain.value = 0;

    this.eqFilters = BAND_FREQUENCIES.map((freq, idx) => {
      const filter = this.audioCtx!.createBiquadFilter();
      filter.type =
        idx === 0
          ? 'lowshelf'
          : idx === BAND_FREQUENCIES.length - 1
            ? 'highshelf'
            : 'peaking';
      filter.frequency.value = freq;
      filter.Q.value = 1.1;
      filter.gain.value = 0;
      return filter;
    });

    // Mid-side stereo width matrix for real virtualizer control
    this.splitter = this.audioCtx.createChannelSplitter(2);
    this.merger = this.audioCtx.createChannelMerger(2);
    this.leftGain = this.audioCtx.createGain();
    this.rightGain = this.audioCtx.createGain();
    this.crossLeftToRight = this.audioCtx.createGain();
    this.crossRightToLeft = this.audioCtx.createGain();

    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.78;

    // Chain: source -> bassFilter -> eq[0..4] -> splitter -> stereo matrix -> merger -> analyser -> destination
    let head: AudioNode = this.sourceNode;
    head.connect(this.bassFilter);
    head = this.bassFilter;

    for (const eq of this.eqFilters) {
      head.connect(eq);
      head = eq;
    }

    head.connect(this.splitter);
    this.splitter.connect(this.leftGain, 0);
    this.splitter.connect(this.rightGain, 1);
    this.splitter.connect(this.crossLeftToRight, 0);
    this.splitter.connect(this.crossRightToLeft, 1);

    this.leftGain.connect(this.merger, 0, 0);
    this.crossRightToLeft.connect(this.merger, 0, 0);

    this.rightGain.connect(this.merger, 0, 1);
    this.crossLeftToRight.connect(this.merger, 0, 1);

    this.merger.connect(this.analyser);
    this.analyser.connect(this.audioCtx.destination);

    this.applyEqSettings(this.eqSettings);
  }

  public applyEqSettings(settings: EqSettings): void {
    this.eqSettings = settings;
    if (!this.audioCtx || !this.bassFilter) return;

    const now = this.audioCtx.currentTime;
    if (!settings.enabled) {
      this.bassFilter.gain.setTargetAtTime(0, now, 0.02);
      for (const f of this.eqFilters) {
        f.gain.setTargetAtTime(0, now, 0.02);
      }
      this.leftGain?.gain.setTargetAtTime(1, now, 0.02);
      this.rightGain?.gain.setTargetAtTime(1, now, 0.02);
      this.crossLeftToRight?.gain.setTargetAtTime(0, now, 0.02);
      this.crossRightToLeft?.gain.setTargetAtTime(0, now, 0.02);
      return;
    }

    // Bass boost (0..100 -> 0..+9dB)
    const bassDb = (settings.bassBoost / 100) * 9;
    this.bassFilter.gain.setTargetAtTime(bassDb, now, 0.02);

    this.eqFilters.forEach((filter, idx) => {
      const gain = settings.bands[idx] ?? 0;
      filter.gain.setTargetAtTime(gain, now, 0.02);
    });

    // Stereo width virtualizer (0..100 -> subtract slight crossfeed to widen stereo image)
    const widthAmount = (settings.virtualizer / 100) * 0.35;
    this.leftGain?.gain.setTargetAtTime(1 + widthAmount * 0.4, now, 0.02);
    this.rightGain?.gain.setTargetAtTime(1 + widthAmount * 0.4, now, 0.02);
    this.crossLeftToRight?.gain.setTargetAtTime(-widthAmount, now, 0.02);
    this.crossRightToLeft?.gain.setTargetAtTime(-widthAmount, now, 0.02);
  }

  public async loadTrack(track: Track, autoPlay: boolean, seekSeconds = 0): Promise<boolean> {
    if (!track.fileBlob) {
      this.callbacks.onError(`Audio data for "${track.title}" is missing. Please re-import the folder.`);
      return false;
    }

    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }

    this.activeObjectUrl = URL.createObjectURL(track.fileBlob);
    this.audio.src = this.activeObjectUrl;
    this.audio.load();

    if (seekSeconds > 0) {
      this.audio.currentTime = seekSeconds;
    }

    this.updateMediaSessionMetadata(track);

    if (autoPlay) {
      try {
        this.ensureWebAudioGraph();
        await this.audio.play();
        return true;
      } catch {
        this.callbacks.onError(`Could not play "${track.title}". Format may not be supported by this browser.`);
        return false;
      }
    }
    return true;
  }

  public async play(): Promise<void> {
    try {
      this.ensureWebAudioGraph();
      await this.audio.play();
    } catch {
      this.callbacks.onError('Playback could not resume. Verify the audio file is accessible.');
    }
  }

  public pause(): void {
    this.audio.pause();
  }

  public seek(seconds: number): void {
    if (!Number.isFinite(seconds)) return;
    const clamped = Math.max(0, Math.min(seconds, this.audio.duration || seconds));
    this.audio.currentTime = clamped;
  }

  public setVolume(volume: number): void {
    this.audio.volume = Math.max(0, Math.min(1, volume));
  }

  public setPlaybackSpeed(speed: number): void {
    this.audio.playbackRate = Math.max(0.5, Math.min(2, speed));
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  private setupMediaSession(): void {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.setActionHandler('play', () => void this.play());
    navigator.mediaSession.setActionHandler('pause', () => this.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => this.callbacks.onMediaPrevious());
    navigator.mediaSession.setActionHandler('nexttrack', () => this.callbacks.onMediaNext());
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (details.seekTime !== undefined) this.seek(details.seekTime);
    });
  }

  private updateMediaSessionMetadata(track: Track): void {
    if (!('mediaSession' in navigator)) return;
    const artwork = track.artworkDataUrl
      ? [{ src: track.artworkDataUrl, sizes: '512x512', type: 'image/jpeg' }]
      : [{ src: '/src/assets/images/faliz_default_cover_1796835562411.jpg', sizes: '512x512', type: 'image/jpeg' }];

    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: track.album,
      artwork,
    });
  }

  public dispose(): void {
    this.audio.pause();
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
    }
    void this.audioCtx?.close();
  }
}
