import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  FileText,
  Heart,
  Info,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { parseLrcContent } from '../services/metadataParser';
import type { DetailViewState, NavTab, SettingsSubPage, Track } from '../types/music';
import { extractArtworkPalette, type ArtworkPalette } from '../utils/colorExtractor';
import { DEFAULT_COVER_ART, formatDuration } from '../utils/formatters';
import { ArtworkTile } from './ArtworkTile';
import { PlayingEqualizerBars } from './ui/GlassPrimitives';

interface NowPlayingModalProps {
  onOpenPlaylistModal: (track: Track) => void;
  onInspectTrack: (track: Track) => void;
  onOpenDetail: (detail: DetailViewState) => void;
  onNavigate: (tab: NavTab, options?: { settingsSection?: SettingsSubPage }) => void;
}

type DrawerMode = 'none' | 'queue' | 'lyrics';

const STATIC_WAVEFORM = [
  0.18, 0.3, 0.24, 0.46, 0.38, 0.68, 0.5, 0.84, 0.94, 0.72,
  0.48, 0.36, 0.6, 0.86, 0.66, 0.46, 0.32, 0.54, 0.76, 0.9,
  0.96, 0.76, 0.52, 0.4, 0.64, 0.84, 0.68, 0.48, 0.3, 0.42,
  0.6, 0.78, 0.54, 0.36, 0.26, 0.18,
];

export const NowPlayingModal: React.FC<NowPlayingModalProps> = ({
  onOpenPlaylistModal,
  onInspectTrack,
  onOpenDetail,
  onNavigate,
}) => {
  const {
    tracks,
    queue,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    shuffle,
    repeatMode,
    preferences,
    isNowPlayingOpen,
    setIsNowPlayingOpen,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    toggleShuffle,
    cycleRepeatMode,
    toggleFavorite,
    updatePreferences,
    updateTrackLrc,
    playTrack,
    reorderQueue,
    removeFromQueue,
    getFrequencyData,
  } = useMusic();

  const [drawer, setDrawer] = useState<DrawerMode>('none');
  const [palette, setPalette] = useState<ArtworkPalette>({
    primary: 'rgba(168, 85, 247, 0.48)',
    secondary: 'rgba(59, 130, 246, 0.42)',
  });
  const [hoverTime, setHoverTime] = useState<{ ratio: number; seconds: number } | null>(null);
  const previousVolumeRef = useRef(preferences.volume > 0 ? preferences.volume : 0.8);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lrcFileInputRef = useRef<HTMLInputElement>(null);

  const backdropSrc = currentTrack?.artworkDataUrl || DEFAULT_COVER_ART;

  useEffect(() => {
    if (!isNowPlayingOpen || !currentTrack) return;
    let active = true;
    void extractArtworkPalette(currentTrack.artworkDataUrl || DEFAULT_COVER_ART).then((res) => {
      if (active) setPalette(res);
    });
    return () => {
      active = false;
    };
  }, [isNowPlayingOpen, currentTrack]);

  // Glowing magenta -> violet -> electric blue waveform synced with live AnalyserNode
  useEffect(() => {
    if (!isNowPlayingOpen) return;
    let rafId = 0;
    const freqBuffer = new Uint8Array(new ArrayBuffer(64));

    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const width = canvas.width;
          const height = canvas.height;
          const midY = height / 2;
          ctx.clearRect(0, 0, width, height);

          const hasLive = isPlaying && getFrequencyData(freqBuffer);
          const barCount = STATIC_WAVEFORM.length;
          const gap = 4.5;
          const barWidth = Math.max(2.5, (width - gap * (barCount - 1)) / barCount);
          const progressRatio = duration > 0 ? currentTime / duration : 0;

          for (let i = 0; i < barCount; i++) {
            const liveVal = hasLive
              ? Math.max(0.16, (freqBuffer[(i * 2) % 48] / 255) * 0.96)
              : STATIC_WAVEFORM[i];
            const halfH = Math.max(3, liveVal * (height * 0.45));
            const x = i * (barWidth + gap);
            const barCenterRatio = (i + 0.5) / barCount;
            const played = barCenterRatio <= progressRatio;
            const hovered = hoverTime !== null && barCenterRatio <= hoverTime.ratio;

            const grad = ctx.createLinearGradient(0, midY - halfH, width, midY + halfH);
            if (played) {
              grad.addColorStop(0, '#EC4899');
              grad.addColorStop(0.5, '#A855F7');
              grad.addColorStop(1, '#38BDF8');
            } else if (hovered) {
              grad.addColorStop(0, 'rgba(236, 72, 153, 0.62)');
              grad.addColorStop(0.5, 'rgba(168, 85, 247, 0.62)');
              grad.addColorStop(1, 'rgba(56, 189, 248, 0.62)');
            } else {
              grad.addColorStop(0, 'rgba(236, 72, 153, 0.28)');
              grad.addColorStop(0.5, 'rgba(168, 85, 247, 0.28)');
              grad.addColorStop(1, 'rgba(56, 189, 248, 0.28)');
            }

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(x, midY - halfH, barWidth, halfH * 2, barWidth / 2);
            ctx.fill();
          }
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isNowPlayingOpen, isPlaying, currentTime, duration, hoverTime, getFrequencyData]);

  const parsedLrc = useMemo(() => {
    if (!currentTrack?.lrcContent) return [];
    return parseLrcContent(currentTrack.lrcContent);
  }, [currentTrack?.lrcContent]);

  const activeLrcIndex = useMemo(() => {
    if (parsedLrc.length === 0) return -1;
    const ms = currentTime * 1000;
    let idx = -1;
    for (let i = 0; i < parsedLrc.length; i++) {
      if (parsedLrc[i].timeMs <= ms) idx = i;
      else break;
    }
    return idx;
  }, [parsedLrc, currentTime]);

  const queueTracks = useMemo(
    () =>
      queue
        .map((id) => tracks.find((t) => t.id === id))
        .filter((t): t is Track => Boolean(t)),
    [queue, tracks],
  );

  const handleWaveformScrub = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  const handleWaveformMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverTime({ ratio, seconds: ratio * duration });
  };

  const handleLrcUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!currentTrack) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await updateTrackLrc(currentTrack.id, text);
    e.target.value = '';
  };

  const handleToggleMute = () => {
    if (preferences.volume > 0) {
      previousVolumeRef.current = preferences.volume;
      updatePreferences({ volume: 0 });
    } else {
      updatePreferences({ volume: previousVolumeRef.current || 0.8 });
    }
  };

  return (
    <AnimatePresence>
      {isNowPlayingOpen && currentTrack && (
        <motion.div
          key="now-playing-stage"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 28 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 faliz-ambient-bg flex flex-col overflow-hidden"
        >
          {/* Dynamic artwork-driven ambient aura */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <img
              src={backdropSrc}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-125 blur-3xl opacity-25 transition-opacity duration-700"
            />
            <div
              className="absolute inset-0 transition-all duration-700"
              style={{
                background: `radial-gradient(circle at 30% 24%, ${palette.primary} 0%, transparent 56%), radial-gradient(circle at 75% 78%, ${palette.secondary} 0%, transparent 58%), linear-gradient(180deg, rgba(22, 12, 61, 0.52) 0%, rgba(12, 8, 38, 0.78) 55%, rgba(8, 12, 42, 0.94) 100%)`,
              }}
            />
          </div>

          {/* Top Bar */}
          <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 pt-5 pb-2 max-w-3xl w-full mx-auto">
            <button
              type="button"
              aria-label="Minimize Now Playing"
              onClick={() => setIsNowPlayingOpen(false)}
              className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
            >
              <ChevronDown className="w-5 h-5" />
            </button>

            <div className="text-center min-w-0 px-3">
              <h2 className="text-sm sm:text-base font-semibold text-white">Now Playing</h2>
              <p className="text-[11px] text-[#C4B5FD] truncate">
                {currentTrack.extension.toUpperCase()} · {currentTrack.album}
              </p>
            </div>

            <button
              type="button"
              aria-label="Open queue"
              onClick={() => setDrawer((prev) => (prev === 'queue' ? 'none' : 'queue'))}
              className={`w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center ${
                drawer === 'queue' ? 'text-[#EC4899] border-[#EC4899]/50' : 'text-white'
              }`}
            >
              <ListMusic className="w-5 h-5" />
            </button>
          </header>

          {/* Main Centered Stage */}
          <main className="relative z-10 flex-1 flex flex-col items-center justify-between px-6 sm:px-8 pt-2 pb-6 max-w-2xl w-full mx-auto overflow-y-auto no-scrollbar">
            <div className="my-auto flex flex-col items-center w-full space-y-5">
              {/* Luminous Album Artwork with Breathing Halo */}
              <motion.div
                key={currentTrack.id}
                initial={{ opacity: 0.5, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="relative"
              >
                {preferences.showArtworkGlow && (
                  <div
                    aria-hidden="true"
                    className={`absolute -inset-5 rounded-full blur-2xl pointer-events-none transition-opacity duration-500 ${
                      isPlaying ? 'animate-halo-breathe opacity-95' : 'opacity-60'
                    }`}
                    style={{
                      background: `radial-gradient(circle, ${palette.primary} 0%, ${palette.secondary} 55%, rgba(236, 72, 153, 0.32) 100%)`,
                    }}
                  />
                )}
                <div className="relative w-56 h-56 sm:w-72 sm:h-72 rounded-full overflow-hidden border-2 border-[#D8B4FE]/45 shadow-[0_24px_64px_rgba(6,4,28,0.75)]">
                  <img
                    src={backdropSrc}
                    alt={currentTrack.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </motion.div>

              {/* Song Title, Clickable Artist & Clickable Album */}
              <div className="text-center max-w-md w-full space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-bold text-white truncate tracking-tight">
                  {currentTrack.title}
                </h1>
                <div className="flex items-center justify-center gap-1.5 text-sm text-[#C4B5FD] min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNowPlayingOpen(false);
                      onOpenDetail({ type: 'artist', name: currentTrack.artist });
                    }}
                    className="hover:text-white transition-colors truncate max-w-[48%]"
                  >
                    {currentTrack.artist}
                  </button>
                  <span aria-hidden="true" className="text-white/40">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNowPlayingOpen(false);
                      onOpenDetail({ type: 'album', name: currentTrack.album });
                    }}
                    className="hover:text-white transition-colors truncate max-w-[48%]"
                  >
                    {currentTrack.album}
                  </button>
                </div>
              </div>

              {/* Gradient Waveform + Seek Bar + Hover Preview + Timestamps */}
              <div className="w-full max-w-md space-y-2 relative">
                {hoverTime && (
                  <div
                    className="pointer-events-none absolute -top-6 -translate-x-1/2 px-2 py-0.5 rounded-full glass-surface-elevated text-[11px] font-mono-tabular text-white"
                    style={{ left: `${hoverTime.ratio * 100}%` }}
                  >
                    {formatDuration(hoverTime.seconds)}
                  </div>
                )}
                <canvas
                  ref={canvasRef}
                  width={440}
                  height={64}
                  onClick={handleWaveformScrub}
                  onMouseMove={handleWaveformMove}
                  onMouseLeave={() => setHoverTime(null)}
                  className="w-full h-[64px] cursor-pointer"
                  title="Click waveform to seek"
                />
                <input
                  type="range"
                  aria-label="Seek position"
                  min={0}
                  max={duration || 100}
                  step={0.5}
                  value={Math.min(currentTime, duration || 100)}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="w-full faliz-range"
                />
                <div className="flex items-center justify-between text-xs font-mono-tabular text-[#C4B5FD]">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
              </div>
            </div>

            {/* 5-Button Playback Controls + Actions + Volume */}
            <div className="w-full max-w-md space-y-4 pt-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Toggle shuffle"
                  onClick={toggleShuffle}
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors ${
                    shuffle
                      ? 'text-[#EC4899] bg-white/15'
                      : 'text-[#E9D5FF] hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Shuffle className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  aria-label="Previous track"
                  onClick={playPrevious}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors active:scale-95"
                >
                  <SkipBack className="w-6 h-6 fill-white" />
                </button>

                <button
                  type="button"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  onClick={togglePlayPause}
                  className="w-16 h-16 rounded-full faliz-glow-btn border border-white/35 flex items-center justify-center text-white"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-white" />
                  ) : (
                    <Play className="w-7 h-7 fill-white ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  aria-label="Next track"
                  onClick={playNext}
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/10 transition-colors active:scale-95"
                >
                  <SkipForward className="w-6 h-6 fill-white" />
                </button>

                <button
                  type="button"
                  aria-label={`Repeat mode: ${repeatMode}`}
                  onClick={cycleRepeatMode}
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors ${
                    repeatMode !== 'off'
                      ? 'text-[#EC4899] bg-white/15'
                      : 'text-[#E9D5FF] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {repeatMode === 'one' ? (
                    <Repeat1 className="w-5 h-5" />
                  ) : (
                    <Repeat className="w-5 h-5" />
                  )}
                </button>
              </div>

              {/* Utility Actions */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  aria-label="Toggle favorite"
                  onClick={() => void toggleFavorite(currentTrack.id)}
                  className="min-h-[40px] px-3 rounded-full glass-surface text-xs font-medium text-white hover:bg-white/15 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      currentTrack.isFavorite ? 'fill-[#EC4899] text-[#EC4899]' : ''
                    }`}
                  />
                  <span className="hidden sm:inline">Favorite</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDrawer('lyrics')}
                  className={`min-h-[40px] px-3 rounded-full glass-surface text-xs font-medium text-white hover:bg-white/15 inline-flex items-center gap-1.5 transition-colors ${
                    drawer === 'lyrics' ? 'border-[#C084FC]/60 bg-white/15' : ''
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Lyrics</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenPlaylistModal(currentTrack)}
                  className="min-h-[40px] px-3 rounded-full glass-surface text-xs font-medium text-white hover:bg-white/15 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Playlist</span>
                </button>

                <button
                  type="button"
                  aria-label="Track information"
                  onClick={() => onInspectTrack(currentTrack)}
                  className="min-h-[40px] px-3 rounded-full glass-surface text-xs font-medium text-white hover:bg-white/15 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Info</span>
                </button>

                <button
                  type="button"
                  aria-label="Open equalizer"
                  onClick={() => {
                    setIsNowPlayingOpen(false);
                    onNavigate('settings', { settingsSection: 'equalizer' });
                  }}
                  className="min-h-[40px] px-3 rounded-full glass-surface text-xs font-medium text-white hover:bg-white/15 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">EQ</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label={preferences.volume === 0 ? 'Unmute' : 'Mute'}
                  onClick={handleToggleMute}
                  className="p-1 text-[#C4B5FD] hover:text-white transition-colors shrink-0"
                >
                  {preferences.volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label="Volume"
                  min={0}
                  max={1}
                  step={0.02}
                  value={preferences.volume}
                  onChange={(e) => updatePreferences({ volume: Number(e.target.value) })}
                  className="w-full faliz-range"
                />
              </div>

              <button
                type="button"
                aria-label="Open queue and lyrics drawer"
                onClick={() => setDrawer('queue')}
                className="mx-auto flex items-center gap-1.5 text-xs text-[#C4B5FD] hover:text-white pt-1 transition-colors"
              >
                <ChevronUp className="w-4 h-4" />
                <span>Queue ({queueTracks.length})</span>
              </button>
            </div>
          </main>

          {/* Queue / Offline Lyrics Overlay Drawer */}
          <AnimatePresence>
            {drawer !== 'none' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setDrawer('none')}
                className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
              >
                <motion.div
                  initial={{ opacity: 0, y: 36 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 36 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-xl max-h-[78vh] rounded-3xl glass-surface-elevated p-5 flex flex-col space-y-4"
                >
                  <div className="w-10 h-1 rounded-full bg-white/25 mx-auto sm:hidden" />

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDrawer('queue')}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                          drawer === 'queue'
                            ? 'faliz-glow-btn text-white'
                            : 'glass-surface text-[#C4B5FD] hover:text-white'
                        }`}
                      >
                        Queue ({queueTracks.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawer('lyrics')}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                          drawer === 'lyrics'
                            ? 'faliz-glow-btn text-white'
                            : 'glass-surface text-[#C4B5FD] hover:text-white'
                        }`}
                      >
                        Offline Lyrics
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label="Close drawer"
                      onClick={() => setDrawer('none')}
                      className="w-9 h-9 rounded-full glass-circle-btn flex items-center justify-center text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {drawer === 'queue' ? (
                    <div className="flex-1 overflow-y-auto divide-y divide-white/10">
                      {queueTracks.map((t, idx) => {
                        const active = t.id === currentTrack.id;
                        return (
                          <div key={`${t.id}-${idx}`} className="flex items-center gap-2.5 py-2.5">
                            <button
                              type="button"
                              onClick={() => void playTrack(t.id, queue)}
                              className="flex-1 min-w-0 flex items-center gap-3 text-left"
                            >
                              <div className="relative shrink-0">
                                <ArtworkTile
                                  src={t.artworkDataUrl}
                                  alt={t.title}
                                  sizeClass="w-10 h-10"
                                  radiusClass="rounded-lg"
                                  isPlaying={active && isPlaying}
                                />
                                {active && isPlaying && (
                                  <div className="absolute inset-0 rounded-lg bg-black/45 flex items-center justify-center">
                                    <PlayingEqualizerBars />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p
                                  className={`text-sm font-medium truncate ${
                                    active ? 'text-[#F0ABFC]' : 'text-white'
                                  }`}
                                >
                                  {t.title}
                                </p>
                                <p className="text-xs text-[#C4B5FD] truncate">{t.artist}</p>
                              </div>
                            </button>
                            <button
                              type="button"
                              aria-label="Move up"
                              disabled={idx === 0}
                              onClick={() => reorderQueue(idx, idx - 1)}
                              className="p-2 text-[#C4B5FD] hover:text-white disabled:opacity-30"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label="Move down"
                              disabled={idx === queueTracks.length - 1}
                              onClick={() => reorderQueue(idx, idx + 1)}
                              className="p-2 text-[#C4B5FD] hover:text-white disabled:opacity-30"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label="Remove"
                              onClick={() => removeFromQueue(t.id)}
                              className="p-2 text-rose-300 hover:text-rose-200"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex-1 overflow-y-auto space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-[#C4B5FD] truncate">
                          {currentTrack.title} · {currentTrack.artist}
                        </p>
                        <input
                          ref={lrcFileInputRef}
                          type="file"
                          accept=".lrc,.txt"
                          onChange={(e) => void handleLrcUpload(e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => lrcFileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-full glass-surface text-xs text-white hover:bg-white/15 shrink-0"
                        >
                          Load .LRC
                        </button>
                      </div>

                      {parsedLrc.length > 0 ? (
                        parsedLrc.map((line, idx) => (
                          <button
                            key={`${line.timeMs}-${idx}`}
                            type="button"
                            onClick={() => seekTo(line.timeMs / 1000)}
                            className={`block w-full text-left py-2 px-3 rounded-xl transition-colors ${
                              idx === activeLrcIndex
                                ? 'text-white font-semibold text-base bg-white/12'
                                : 'text-[#C4B5FD] text-sm hover:text-white hover:bg-white/[0.05]'
                            }`}
                          >
                            {line.text}
                          </button>
                        ))
                      ) : currentTrack.embeddedLyrics ? (
                        <pre className="whitespace-pre-wrap font-sans text-sm text-white/90 leading-relaxed">
                          {currentTrack.embeddedLyrics}
                        </pre>
                      ) : (
                        <p className="py-8 text-center text-xs text-[#C4B5FD]">
                          No embedded lyrics found. Load a local .lrc file for synchronized offline lyrics.
                        </p>
                      )}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
