import React from 'react';
import { Heart, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { ArtworkTile } from './ArtworkTile';

export const MiniPlayer: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    togglePlayPause,
    playNext,
    playPrevious,
    toggleFavorite,
    setIsNowPlayingOpen,
  } = useMusic();

  if (!currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="rounded-[26px] glass-surface-elevated overflow-hidden px-3 py-1.5 relative">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setIsNowPlayingOpen(true)}
          className="flex flex-1 min-w-0 items-center gap-3 text-left min-h-[46px]"
        >
          <ArtworkTile
            src={currentTrack.artworkDataUrl}
            alt={currentTrack.title}
            sizeClass="w-10 h-10"
            radiusClass="rounded-xl"
            isPlaying={isPlaying}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{currentTrack.title}</p>
            <p className="text-xs text-[#C4B5FD] truncate">{currentTrack.artist}</p>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label={currentTrack.isFavorite ? 'Remove favorite' : 'Favorite'}
            onClick={() => void toggleFavorite(currentTrack.id)}
            className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#C4B5FD] hover:text-white transition-colors"
          >
            <Heart
              className={`w-4 h-4 ${
                currentTrack.isFavorite ? 'fill-[#EC4899] text-[#EC4899]' : ''
              }`}
            />
          </button>

          <button
            type="button"
            aria-label="Previous track"
            onClick={playPrevious}
            className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-[#E9D5FF] hover:text-white hover:bg-white/10 transition-colors"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={togglePlayPause}
            className="w-10 h-10 rounded-full faliz-glow-btn text-white flex items-center justify-center border border-white/25"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-white" />
            ) : (
              <Play className="w-4 h-4 fill-white ml-0.5" />
            )}
          </button>

          <button
            type="button"
            aria-label="Next track"
            onClick={playNext}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#E9D5FF] hover:text-white hover:bg-white/10 transition-colors"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>
        </div>
      </div>

      {/* Subtle bottom gradient progress indicator */}
      <div className="absolute bottom-0 left-4 right-4 h-[2.5px] bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#A855F7] via-[#EC4899] to-[#3B82F6] transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
