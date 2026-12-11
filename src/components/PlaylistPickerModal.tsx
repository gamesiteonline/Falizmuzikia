import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type { Track } from '../types/music';

interface PlaylistPickerModalProps {
  track: Track | null;
  onClose: () => void;
}

export const PlaylistPickerModal: React.FC<PlaylistPickerModalProps> = ({
  track,
  onClose,
}) => {
  const { playlists, addTrackToPlaylist, createPlaylist } = useMusic();
  const [newName, setNewName] = useState('');

  if (!track) return null;

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createPlaylist(newName, [track.id]);
    setNewName('');
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl glass-surface-elevated p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-white">Add to Playlist</h3>
            <p className="text-xs text-[#C4B5FD] truncate mt-0.5">{track.title}</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full glass-circle-btn text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleCreateAndAdd(e)} className="flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name..."
            className="h-10 flex-1 px-4 rounded-full glass-input text-sm text-white placeholder:text-[#C4B5FD]/60"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-full faliz-glow-btn text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create</span>
          </button>
        </form>

        <div className="max-h-60 overflow-y-auto divide-y divide-white/10">
          {playlists.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#C4B5FD]">
              No existing playlists. Create one above.
            </p>
          ) : (
            playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  void addTrackToPlaylist(pl.id, track.id);
                  onClose();
                }}
                className="w-full py-3 px-2.5 flex items-center justify-between text-left hover:bg-white/[0.08] rounded-xl transition-colors"
              >
                <span className="text-sm font-medium text-white truncate">{pl.name}</span>
                <span className="text-xs font-mono-tabular text-[#C4B5FD] shrink-0 ml-2">
                  {pl.trackIds.length} {pl.trackIds.length === 1 ? 'song' : 'songs'}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
