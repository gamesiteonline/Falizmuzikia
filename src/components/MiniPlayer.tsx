import React from 'react';
import { Heart, Pause, Play, SkipForward } from 'lucide-react';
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
    toggleFavorite,
    setIsNowPlayingOpen,
  } = useMusic();

  if (!currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="rounded-full glass-pill-nav overflow-hidden px-3 py-1.5 relative">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setIsNowPlayingOpen(true)}
          className="flex flex-1 min-w-0 items-center gap-3 text-left min-h-[44px]"
        >
          <ArtworkTile
            src={currentTrack.artworkDataUrl}
            alt={currentTrack.title}
            sizeClass="w-10 h-10"
            radiusClass="rounded-full"
            isPlaying={isPlaying}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white truncate">{currentTrack.title}</p>
            <p className="text-xs text-white/65 truncate">{currentTrack.artist}</p>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label={currentTrack.isFavorite ? 'Remove favorite' : 'Favorite'}
            onClick={() => void toggleFavorite(currentTrack.id)}
            className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-white/75 hover:text-white"
          >
            <Heart
              className={`w-4 h-4 ${
                currentTrack.isFavorite ? 'fill-[#A855F7] text-[#A855F7]' : ''
              }`}
            />
          </button>

          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={togglePlayPause}
            className="w-10 h-10 rounded-full bg-[#A855F7] text-white flex items-center justify-center"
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
            className="w-10 h-10 rounded-full flex items-center justify-center text-white/80 hover:text-white"
          >
            <SkipForward className="w-4 h-4 fill-white" />
          </button>
        </div>
      </div>

      {/* Subtle bottom progress accent */}
      <div className="absolute bottom-0 left-5 right-5 h-[2px] bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#A855F7] transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
