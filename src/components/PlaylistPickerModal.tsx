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
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl glass-surface-elevated p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-white">Add to Playlist</h3>
            <p className="text-xs text-slate-400 truncate mt-0.5">{track.title}</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleCreateAndAdd(e)} className="flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name..."
            className="h-10 flex-1 px-3.5 rounded-xl glass-input text-sm text-white placeholder:text-slate-500"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
            style={{
              background:
                'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
            }}
          >
            <Plus className="w-4 h-4" />
            <span>Create</span>
          </button>
        </form>

        <div className="max-h-60 overflow-y-auto divide-y divide-white/[0.06]">
          {playlists.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">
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
                className="w-full py-3 px-2 flex items-center justify-between text-left hover:bg-white/[0.05] rounded-xl"
              >
                <span className="text-sm font-medium text-white truncate">{pl.name}</span>
                <span className="text-xs font-mono-tabular text-slate-400">
                  {pl.trackIds.length} songs
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
