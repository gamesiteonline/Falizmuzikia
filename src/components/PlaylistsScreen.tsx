import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  ChevronLeft,
  Edit3,
  Heart,
  Play,
  Plus,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type { NavTab, Playlist, Track } from '../types/music';
import { DEFAULT_COVER_ART, formatDuration } from '../utils/formatters';
import { ArtworkTile } from './ArtworkTile';

interface PlaylistsScreenProps {
  initialSelectedPlaylistId?: string | null;
  onNavigate?: (tab: NavTab) => void;
}

export const PlaylistsScreen: React.FC<PlaylistsScreenProps> = ({
  initialSelectedPlaylistId,
  onNavigate,
}) => {
  const {
    tracks,
    playlists,
    createPlaylist,
    renamePlaylist,
    updatePlaylistCover,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    playPlaylist,
    playTrack,
  } = useMusic();

  const [activeId, setActiveId] = useState<string | null>(initialSelectedPlaylistId ?? null);
  const [creatingOpen, setCreatingOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSelectedPlaylistId) {
      setActiveId(initialSelectedPlaylistId);
    }
  }, [initialSelectedPlaylistId]);

  const favoriteTracks = useMemo(() => tracks.filter((t) => t.isFavorite), [tracks]);

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === activeId) ?? null,
    [playlists, activeId],
  );

  const activeTracks = useMemo(() => {
    if (activeId === 'favorites') return favoriteTracks;
    if (!activePlaylist) return [];
    return activePlaylist.trackIds
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));
  }, [activeId, favoriteTracks, activePlaylist, tracks]);

  const activeDuration = useMemo(
    () => activeTracks.reduce((sum, t) => sum + (t.duration || 0), 0),
    [activeTracks],
  );

  const recentlyPlayedPlaylists = useMemo(
    () =>
      [...playlists]
        .filter((p) => p.lastPlayedAt)
        .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0)),
    [playlists],
  );

  const resolvePlaylistCover = (pl: Playlist): string => {
    if (pl.coverImageDataUrl) return pl.coverImageDataUrl;
    for (const tid of pl.trackIds) {
      const found = tracks.find((t) => t.id === tid);
      if (found?.artworkDataUrl) return found.artworkDataUrl;
    }
    return DEFAULT_COVER_ART;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = await createPlaylist(newName);
    setNewName('');
    setCreatingOpen(false);
    setActiveId(created.id);
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activePlaylist) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void updatePlaylistCover(activePlaylist.id, reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Detail View for Selected Playlist / Favorites
  if (activeId) {
    return (
      <div className="space-y-6 pb-8">
        <header className="flex items-center justify-between gap-4 pt-1">
          <button
            type="button"
            aria-label="Back to Playlists"
            onClick={() => {
              setActiveId(null);
              setEditingName(false);
              setPickerOpen(false);
            }}
            className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <h1 className="text-lg font-semibold text-white truncate">
            {activeId === 'favorites' ? 'Favorites' : activePlaylist?.name ?? 'Playlist'}
          </h1>

          {activePlaylist ? (
            <button
              type="button"
              aria-label="Delete playlist"
              onClick={() => {
                void deletePlaylist(activePlaylist.id);
                setActiveId(null);
              }}
              className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-rose-300"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          ) : (
            <div className="w-11" />
          )}
        </header>

        {/* Playlist Hero */}
        <section className="rounded-3xl glass-surface-elevated p-5 flex flex-col sm:flex-row items-center gap-5">
          <div className="relative shrink-0">
            {activeId === 'favorites' ? (
              <div className="w-28 h-28 rounded-2xl bg-gradient-to-br from-[#EC4899] via-[#A855F7] to-[#6366F1] flex items-center justify-center text-white shadow-xl">
                <Heart className="w-12 h-12 fill-white" />
              </div>
            ) : (
              <div className="relative w-28 h-28 rounded-2xl overflow-hidden border border-white/20">
                <img
                  src={activePlaylist ? resolvePlaylistCover(activePlaylist) : DEFAULT_COVER_ART}
                  alt={activePlaylist?.name ?? 'Playlist'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {activePlaylist && (
                  <>
                    <button
                      type="button"
                      aria-label="Edit playlist artwork"
                      onClick={() => coverInputRef.current?.click()}
                      className="absolute bottom-1.5 right-1.5 w-8 h-8 rounded-full bg-black/65 backdrop-blur-md text-white flex items-center justify-center border border-white/25"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
            {editingName && activePlaylist ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void renamePlaylist(activePlaylist.id, renameDraft);
                  setEditingName(false);
                }}
                className="flex items-center gap-2 justify-center sm:justify-start"
              >
                <input
                  type="text"
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  className="h-10 px-3 rounded-xl glass-input text-sm text-white"
                  autoFocus
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl faliz-glow-btn text-xs font-semibold text-white"
                >
                  Save
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h2 className="text-xl font-bold text-white truncate">
                  {activeId === 'favorites' ? 'Favorites' : activePlaylist?.name}
                </h2>
                {activePlaylist && (
                  <button
                    type="button"
                    aria-label="Rename playlist"
                    onClick={() => {
                      setRenameDraft(activePlaylist.name);
                      setEditingName(true);
                    }}
                    className="p-1.5 rounded-full glass-circle-btn text-white/80"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <p className="text-xs text-[#C4B5FD] font-mono-tabular">
              {activeTracks.length} song{activeTracks.length === 1 ? '' : 's'} ·{' '}
              {formatDuration(activeDuration)}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              {activeTracks.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeId === 'favorites') {
                        void playTrack(
                          favoriteTracks[0].id,
                          favoriteTracks.map((t) => t.id),
                        );
                      } else if (activePlaylist) {
                        void playPlaylist(activePlaylist.id, false);
                      }
                    }}
                    className="h-10 px-5 rounded-full faliz-glow-btn text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Play All</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeId === 'favorites') {
                        const shuffled = [...favoriteTracks]
                          .sort(() => Math.random() - 0.5)
                          .map((t) => t.id);
                        void playTrack(shuffled[0], shuffled);
                      } else if (activePlaylist) {
                        void playPlaylist(activePlaylist.id, true);
                      }
                    }}
                    className="h-10 px-4 rounded-full glass-surface text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Shuffle</span>
                  </button>
                </>
              )}
              {activePlaylist && (
                <button
                  type="button"
                  onClick={() => setPickerOpen((prev) => !prev)}
                  className="h-10 px-4 rounded-full glass-surface text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tracks</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Add Tracks Drawer */}
        {pickerOpen && activePlaylist && (
          <div className="rounded-3xl glass-surface p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-white">Select local tracks to add</p>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="text-xs text-[#C4B5FD] hover:text-white"
              >
                Done
              </button>
            </div>
            {tracks.length === 0 ? (
              <p className="text-xs text-[#C4B5FD]">Import local music first to add songs.</p>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-white/10">
                {tracks.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-2 gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white truncate">{t.title}</p>
                      <p className="text-[11px] text-[#C4B5FD] truncate">{t.artist}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void addTrackToPlaylist(activePlaylist.id, t.id)}
                      className="px-3 py-1.5 rounded-full glass-surface text-xs text-white hover:bg-white/15 shrink-0"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tracks List */}
        {activeTracks.length === 0 ? (
          <div className="rounded-3xl glass-surface p-8 text-center text-sm text-[#C4B5FD]">
            {activeId === 'favorites'
              ? 'Tap the heart icon on any song to build your Favorites playlist.'
              : 'This playlist is empty. Tap "Add Tracks" above to add songs.'}
          </div>
        ) : (
          <div className="space-y-1.5">
            {activeTracks.map((track, idx) => (
              <div
                key={`${track.id}-${idx}`}
                className="flex items-center gap-3 rounded-2xl glass-surface px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    void playTrack(
                      track.id,
                      activeTracks.map((t) => t.id),
                    )
                  }
                  className="flex-1 min-w-0 flex items-center gap-3 text-left min-h-[44px]"
                >
                  <ArtworkTile
                    src={track.artworkDataUrl}
                    alt={track.title}
                    sizeClass="w-11 h-11"
                    radiusClass="rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-white truncate">{track.title}</p>
                    <p className="text-xs text-[#C4B5FD] truncate">{track.artist}</p>
                  </div>
                </button>
                <span className="text-xs font-mono-tabular text-[#C4B5FD] hidden sm:inline">
                  {formatDuration(track.duration)}
                </span>
                {activePlaylist && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label="Move track up"
                      disabled={idx === 0}
                      onClick={() => void reorderPlaylistTrack(activePlaylist.id, idx, idx - 1)}
                      className="p-2 text-[#C4B5FD] hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move track down"
                      disabled={idx === activeTracks.length - 1}
                      onClick={() => void reorderPlaylistTrack(activePlaylist.id, idx, idx + 1)}
                      className="p-2 text-[#C4B5FD] hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Remove track"
                      onClick={() => void removeTrackFromPlaylist(activePlaylist.id, idx)}
                      className="p-2 text-rose-300 hover:text-rose-200"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Screen 5 Grid View
  return (
    <div className="space-y-6 pb-8">
      <header className="flex items-center justify-between gap-4 pt-1">
        <button
          type="button"
          aria-label="Back to Home"
          onClick={() => onNavigate?.('home')}
          className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h1 className="text-lg sm:text-xl font-semibold text-white">Playlists</h1>

        <button
          type="button"
          aria-label="Create playlist"
          onClick={() => setCreatingOpen((prev) => !prev)}
          className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
        >
          <Plus className="w-5 h-5" />
        </button>
      </header>

      {creatingOpen && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="rounded-3xl glass-surface-elevated p-4 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name..."
            className="h-11 flex-1 px-4 rounded-full glass-input text-sm text-white placeholder:text-[#C4B5FD]/65"
            autoFocus
          />
          <button
            type="submit"
            className="h-11 px-5 rounded-full faliz-glow-btn text-xs font-semibold text-white whitespace-nowrap"
          >
            Create
          </button>
        </form>
      )}

      {/* 3-Column Card Grid matching Screen 5 */}
      <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
        {/* Create Playlist Glowing Card */}
        <button
          type="button"
          onClick={() => setCreatingOpen(true)}
          className="aspect-[4/5] rounded-3xl faliz-glow-btn border border-white/30 p-4 flex flex-col items-center justify-center gap-3 text-center"
        >
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
            <Plus className="w-6 h-6 text-white" />
          </div>
          <span className="text-sm font-semibold text-white">Create Playlist</span>
        </button>

        {/* Favorites Glowing Card */}
        <button
          type="button"
          onClick={() => setActiveId('favorites')}
          className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-[#EC4899]/50 bg-gradient-to-br from-[#7C3AED] via-[#A855F7] to-[#EC4899] p-4 flex flex-col items-center justify-end text-center shadow-lg shadow-[#EC4899]/25"
        >
          <div className="my-auto w-16 h-16 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/30">
            <Heart className="w-8 h-8 text-white fill-white" />
          </div>
          <p className="text-sm font-bold text-white">Favorites</p>
          <p className="text-xs text-white/80 font-mono-tabular">
            {favoriteTracks.length} song{favoriteTracks.length === 1 ? '' : 's'}
          </p>
        </button>

        {/* Custom Playlists */}
        {playlists.map((pl) => (
          <button
            key={pl.id}
            type="button"
            onClick={() => setActiveId(pl.id)}
            className="group relative aspect-[4/5] rounded-3xl overflow-hidden border border-white/20 text-left"
          >
            <img
              src={resolvePlaylistCover(pl)}
              alt={pl.name}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <div className="absolute bottom-3.5 left-3.5 right-3.5">
              <p className="text-sm font-bold text-white truncate">{pl.name}</p>
              <p className="text-xs text-[#E9D5FF] font-mono-tabular">
                {pl.trackIds.length} song{pl.trackIds.length === 1 ? '' : 's'}
              </p>
            </div>
          </button>
        ))}
      </section>

      {/* Recently Played Playlists */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Recently Played</h2>
        </div>

        {recentlyPlayedPlaylists.length === 0 ? (
          <div className="rounded-2xl glass-surface p-5 text-xs text-[#C4B5FD]">
            Play any custom playlist to see it appear in Recently Played.
          </div>
        ) : (
          <div className="space-y-2">
            {recentlyPlayedPlaylists.map((pl) => (
              <div
                key={pl.id}
                className="rounded-2xl glass-surface px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setActiveId(pl.id)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <img
                    src={resolvePlaylistCover(pl)}
                    alt={pl.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/15"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{pl.name}</p>
                    <p className="text-xs text-[#C4B5FD] font-mono-tabular">
                      {pl.trackIds.length} song{pl.trackIds.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Play ${pl.name}`}
                  onClick={() => void playPlaylist(pl.id)}
                  className="w-10 h-10 rounded-full glass-circle-btn flex items-center justify-center text-white shrink-0"
                >
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
