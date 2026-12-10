import React, { useState } from 'react';
import { Heart, Info, ListPlus, MoreHorizontal, Play, Plus, Trash2 } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type { Track } from '../types/music';
import { formatDuration, formatFileSize } from '../utils/formatters';
import { ArtworkTile } from './ArtworkTile';

interface TrackRowProps {
  track: Track;
  index?: number;
  queueIds?: string[];
  onOpenPlaylistModal?: (track: Track) => void;
  onInspectTrack?: (track: Track) => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  track,
  index,
  queueIds,
  onOpenPlaylistModal,
  onInspectTrack,
}) => {
  const { currentTrack, isPlaying, playTrack, toggleFavorite, enqueueNext, removeTrack } = useMusic();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = currentTrack?.id === track.id;

  return (
    <div
      className={`group relative flex items-center gap-3.5 px-3 py-2.5 rounded-2xl transition-colors ${
        isActive
          ? 'bg-white/[0.08] border border-white/12'
          : 'hover:bg-white/[0.04] border border-transparent'
      }`}
    >
      {index !== undefined && (
        <span className="hidden sm:inline-block w-6 text-center text-xs font-mono-tabular text-slate-500">
          {index + 1}
        </span>
      )}

      <button
        type="button"
        onClick={() => void playTrack(track.id, queueIds)}
        className="flex flex-1 min-w-0 items-center gap-3.5 text-left min-h-[44px]"
      >
        <div className="relative">
          <ArtworkTile
            src={track.artworkDataUrl}
            alt={`${track.title} artwork`}
            sizeClass="w-12 h-12"
            radiusClass="rounded-xl"
            isPlaying={isActive && isPlaying}
          />
          {isActive && (
            <div className="absolute inset-0 rounded-xl bg-black/45 flex items-center justify-center">
              <Play className="w-4 h-4 text-white fill-white" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p
            className={`text-sm font-medium truncate ${
              isActive ? 'text-white' : 'text-slate-100'
            }`}
          >
            {track.title}
          </p>
          <p className="text-xs text-slate-400 truncate mt-0.5">
            <span>{track.artist}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{track.album}</span>
            <span className="hidden md:inline mx-1.5" aria-hidden="true">·</span>
            <span className="hidden md:inline">{track.extension}</span>
          </p>
        </div>
      </button>

      <div className="flex items-center gap-1 shrink-0">
        <span className="hidden sm:inline-block text-xs font-mono-tabular text-slate-400 mr-2">
          {formatDuration(track.duration)}
        </span>

        <button
          type="button"
          aria-label={track.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          onClick={() => void toggleFavorite(track.id)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          <Heart
            className={`w-4 h-4 ${
              track.isFavorite ? 'fill-[#7C5CFF] text-[#7C5CFF]' : ''
            }`}
          />
        </button>

        <div className="relative">
          <button
            type="button"
            aria-label="Track options"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-11 z-40 w-52 rounded-2xl glass-surface-elevated p-1.5 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    enqueueNext(track.id);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-200 hover:bg-white/10 text-left"
                >
                  <ListPlus className="w-4 h-4 text-slate-400" />
                  <span>Play Next</span>
                </button>
                {onOpenPlaylistModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPlaylistModal(track);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-200 hover:bg-white/10 text-left"
                  >
                    <Plus className="w-4 h-4 text-slate-400" />
                    <span>Add to Playlist</span>
                  </button>
                )}
                {onInspectTrack && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onInspectTrack(track);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-slate-200 hover:bg-white/10 text-left"
                  >
                    <Info className="w-4 h-4 text-slate-400" />
                    <span>Track Info ({formatFileSize(track.fileSize)})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void removeTrack(track.id);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-rose-400 hover:bg-rose-500/10 text-left"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove from Library</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
