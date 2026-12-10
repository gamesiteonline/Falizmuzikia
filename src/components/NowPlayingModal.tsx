import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { parseLrcContent } from '../services/metadataParser';
import type { DetailViewState, NavTab, Track } from '../types/music';
import { DEFAULT_COVER_ART, formatDuration } from '../utils/formatters';
import { ArtworkTile } from './ArtworkTile';

interface NowPlayingModalProps {
  onOpenPlaylistModal: (track: Track) => void;
  onInspectTrack: (track: Track) => void;
  onOpenDetail: (detail: DetailViewState) => void;
  onNavigate: (tab: NavTab) => void;
}

type DrawerMode = 'none' | 'queue' | 'lyrics';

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lrcFileInputRef = useRef<HTMLInputElement>(null);

  // Glowing magenta -> violet -> electric blue waveform synced with live AnalyserNode
  useEffect(() => {
    if (!isNowPlayingOpen) return;
    let rafId = 0;
    const freqBuffer = new Uint8Array(new ArrayBuffer(64));
    const staticProfile = [
      0.16, 0.28, 0.22, 0.44, 0.36, 0.65, 0.48, 0.82, 0.94, 0.70,
      0.46, 0.34, 0.58, 0.86, 0.64, 0.44, 0.30, 0.52, 0.74, 0.90,
      0.96, 0.74, 0.50, 0.38, 0.62, 0.84, 0.66, 0.46, 0.28, 0.40,
      0.58, 0.76, 0.52, 0.34, 0.24, 0.16,
    ];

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
          const barCount = staticProfile.length;
          const gap = 4;
          const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);
          const progressRatio = duration > 0 ? currentTime / duration : 0;

          for (let i = 0; i < barCount; i++) {
            const liveVal = hasLive
              ? Math.max(0.14, (freqBuffer[(i * 2) % 48] / 255) * 0.95)
              : staticProfile[i];
            const halfH = Math.max(3, liveVal * (height * 0.46));
            const x = i * (barWidth + gap);
            const played = i / barCount <= progressRatio;

            const grad = ctx.createLinearGradient(0, midY - halfH, width, midY + halfH);
            if (played) {
              grad.addColorStop(0, '#EC4899');
              grad.addColorStop(0.5, '#A855F7');
              grad.addColorStop(1, '#38BDF8');
            } else {
              grad.addColorStop(0, 'rgba(236, 72, 153, 0.38)');
              grad.addColorStop(0.5, 'rgba(168, 85, 247, 0.38)');
              grad.addColorStop(1, 'rgba(56, 189, 248, 0.38)');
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
  }, [isNowPlayingOpen, isPlaying, currentTime, duration, getFrequencyData]);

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

  if (!isNowPlayingOpen || !currentTrack) return null;

  const backdropSrc = currentTrack.artworkDataUrl || DEFAULT_COVER_ART;

  const handleWaveformScrub = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  const handleLrcUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await updateTrackLrc(currentTrack.id, text);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 faliz-ambient-bg flex flex-col overflow-hidden">
      {/* Dynamic blurred artwork atmosphere */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <img
          src={backdropSrc}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-125 blur-3xl opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#230B52]/55 via-[#160D3D]/65 to-[#081238]/90" />
      </div>

      {/* Top Bar: Minimize v | Now Playing | Queue button */}
      <header className="relative z-10 flex items-center justify-between px-5 sm:px-8 pt-5 pb-2 max-w-3xl w-full mx-auto">
        <button
          type="button"
          aria-label="Minimize Now Playing"
          onClick={() => setIsNowPlayingOpen(false)}
          className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
        >
          <ChevronDown className="w-5 h-5" />
        </button>

        <h2 className="text-base font-medium text-[#E9D5FF]">Now Playing</h2>

        <button
          type="button"
          aria-label="Open queue"
          onClick={() => setDrawer((prev) => (prev === 'queue' ? 'none' : 'queue'))}
          className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
        >
          <ListMusic className="w-5 h-5" />
        </button>
      </header>

      {/* Main Centered Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-between px-6 sm:px-8 pt-3 pb-6 max-w-2xl w-full mx-auto overflow-y-auto">
        <div className="my-auto flex flex-col items-center w-full space-y-5">
          {/* Glowing Circular Album Artwork */}
          <div className="relative">
            {preferences.showArtworkGlow && (
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-full bg-gradient-to-tr from-[#38BDF8]/45 via-[#A855F7]/45 to-[#EC4899]/45 blur-2xl pointer-events-none"
              />
            )}
            <div
              className={`relative w-60 h-60 sm:w-72 sm:h-72 rounded-full overflow-hidden border-2 border-[#C084FC]/60 shadow-2xl ${
                isPlaying ? 'animate-disc-spin' : ''
              }`}
            >
              <img
                src={backdropSrc}
                alt={currentTrack.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Song Title & Clickable Artist */}
          <div className="text-center max-w-md w-full space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-white truncate">
              {currentTrack.title}
            </h1>
            <button
              type="button"
              onClick={() => {
                setIsNowPlayingOpen(false);
                onOpenDetail({ type: 'artist', name: currentTrack.artist });
              }}
              className="text-sm text-[#C4B5FD] hover:text-white truncate max-w-full"
            >
              {currentTrack.artist}
            </button>
          </div>

          {/* Gradient Waveform + Seek Bar + Timestamps */}
          <div className="w-full max-w-md space-y-2.5">
            <canvas
              ref={canvasRef}
              width={420}
              height={68}
              onClick={handleWaveformScrub}
              className="w-full h-[68px] cursor-pointer"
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

        {/* 5-Button Playback Controls + Additional Actions */}
        <div className="w-full max-w-md space-y-4 pt-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Toggle shuffle"
              onClick={toggleShuffle}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors ${
                shuffle ? 'text-[#EC4899] bg-white/15' : 'text-[#E9D5FF] hover:text-white'
              }`}
            >
              <Shuffle className="w-5 h-5" />
            </button>

            <button
              type="button"
              aria-label="Previous track"
              onClick={playPrevious}
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/10"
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
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-full text-white hover:bg-white/10"
            >
              <SkipForward className="w-6 h-6 fill-white" />
            </button>

            <button
              type="button"
              aria-label={`Repeat mode: ${repeatMode}`}
              onClick={cycleRepeatMode}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors ${
                repeatMode !== 'off' ? 'text-[#EC4899] bg-white/15' : 'text-[#E9D5FF] hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-5 h-5" />
              ) : (
                <Repeat className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Additional Actions: Favorite, Lyrics, Add to Playlist, Track Info, Equalizer */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              aria-label="Toggle favorite"
              onClick={() => void toggleFavorite(currentTrack.id)}
              className="min-h-[40px] px-3 rounded-full glass-surface text-xs text-white inline-flex items-center gap-1.5"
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
              className="min-h-[40px] px-3 rounded-full glass-surface text-xs text-white inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Lyrics</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPlaylistModal(currentTrack)}
              className="min-h-[40px] px-3 rounded-full glass-surface text-xs text-white inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Playlist</span>
            </button>

            <button
              type="button"
              aria-label="Track information"
              onClick={() => onInspectTrack(currentTrack)}
              className="min-h-[40px] px-3 rounded-full glass-surface text-xs text-white inline-flex items-center gap-1.5"
            >
              <Info className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Info</span>
            </button>

            <button
              type="button"
              aria-label="Open equalizer"
              onClick={() => {
                setIsNowPlayingOpen(false);
                onNavigate('settings');
              }}
              className="min-h-[40px] px-3 rounded-full glass-surface text-xs text-white inline-flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">EQ</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-[#C4B5FD] shrink-0" />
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
            className="mx-auto flex items-center justify-center text-[#C4B5FD] hover:text-white pt-1"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
        </div>
      </main>

      {/* Queue / Offline Lyrics Overlay Drawer */}
      {drawer !== 'none' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[78vh] rounded-3xl glass-surface-elevated p-5 flex flex-col space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawer('queue')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium ${
                    drawer === 'queue' ? 'faliz-glow-btn text-white' : 'glass-surface text-[#C4B5FD]'
                  }`}
                >
                  Queue ({queueTracks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDrawer('lyrics')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium ${
                    drawer === 'lyrics' ? 'faliz-glow-btn text-white' : 'glass-surface text-[#C4B5FD]'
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
                {queueTracks.map((t, idx) => (
                  <div key={`${t.id}-${idx}`} className="flex items-center gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => void playTrack(t.id, queue)}
                      className="flex-1 min-w-0 flex items-center gap-3 text-left"
                    >
                      <ArtworkTile
                        src={t.artworkDataUrl}
                        alt={t.title}
                        sizeClass="w-10 h-10"
                        radiusClass="rounded-lg"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            t.id === currentTrack.id ? 'text-[#E879F9]' : 'text-white'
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
                ))}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-3">
                <div className="flex items-center justify-between">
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
                    className="px-3 py-1.5 rounded-full glass-surface text-xs text-white hover:bg-white/15"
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
                      className={`block w-full text-left py-1.5 px-2 rounded-xl transition-colors ${
                        idx === activeLrcIndex
                          ? 'text-white font-semibold text-base bg-white/10'
                          : 'text-[#C4B5FD] text-sm hover:text-white'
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
          </div>
        </div>
      )}
    </div>
  );
};
