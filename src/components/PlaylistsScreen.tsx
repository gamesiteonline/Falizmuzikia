import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Edit3,
  Heart,
  Pause,
  Play,
  Plus,
  Search,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type { NavTab, Playlist, Track } from '../types/music';
import { DEFAULT_COVER_ART, formatDuration } from '../utils/formatters';
import { ArtworkTile } from './ArtworkTile';
import {
  PageHeader,
  PlayingEqualizerBars,
  SectionHeader,
  SongRow,
} from './ui/GlassPrimitives';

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
    currentTrack,
    isPlaying,
    createPlaylist,
    renamePlaylist,
    updatePlaylistCover,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    playPlaylist,
    playTrack,
    toggleFavorite,
  } = useMusic();

  const [activeId, setActiveId] = useState<string | null>(initialSelectedPlaylistId ?? null);
  const [creatingOpen, setCreatingOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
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

  const pickerFilteredTracks = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q),
    );
  }, [tracks, pickerQuery]);

  const resolvePlaylistCover = (pl: Playlist): string => {
    if (pl.coverImageDataUrl) return pl.coverImageDataUrl;
    for (const tid of pl.trackIds) {
      const found = tracks.find((t) => t.id === tid);
      if (found?.artworkDataUrl) return found.artworkDataUrl;
    }
    return DEFAULT_COVER_ART;
  };

  const resolvePlaylistMosaic = (pl: Playlist): string[] => {
    if (pl.coverImageDataUrl) return [];
    const seen = new Set<string>();
    const arts: string[] = [];
    for (const tid of pl.trackIds) {
      const found = tracks.find((t) => t.id === tid);
      if (found?.artworkDataUrl && !seen.has(found.artworkDataUrl)) {
        seen.add(found.artworkDataUrl);
        arts.push(found.artworkDataUrl);
        if (arts.length === 4) break;
      }
    }
    return arts.length === 4 ? arts : [];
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
    const mosaic = activePlaylist ? resolvePlaylistMosaic(activePlaylist) : [];

    return (
      <div className="space-y-6 pb-8">
        <PageHeader
          title={activeId === 'favorites' ? 'Favorites' : activePlaylist?.name ?? 'Playlist'}
          backLabel="Back to Playlists"
          onBack={() => {
            setActiveId(null);
            setEditingName(false);
            setPickerOpen(false);
            setConfirmDelete(false);
          }}
          rightSlot={
            activePlaylist ? (
              <button
                type="button"
                aria-label="Delete playlist"
                onClick={() => setConfirmDelete((prev) => !prev)}
                className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-rose-300 hover:text-rose-200"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : undefined
          }
        />

        {confirmDelete && activePlaylist && (
          <div className="rounded-2xl glass-surface-elevated border-rose-400/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-white">
              Delete <span className="font-semibold">{activePlaylist.name}</span>? Tracks remain in
              your library.
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3.5 py-1.5 rounded-full glass-surface text-xs font-medium text-[#E9D5FF] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void deletePlaylist(activePlaylist.id);
                  setConfirmDelete(false);
                  setActiveId(null);
                }}
                className="px-3.5 py-1.5 rounded-full bg-rose-500/80 hover:bg-rose-500 text-xs font-semibold text-white transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Playlist Hero */}
        <section className="rounded-[24px] glass-surface-elevated p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
          <div className="relative shrink-0">
            {activeId === 'favorites' ? (
              <div className="w-32 h-32 rounded-[22px] bg-gradient-to-br from-[#EC4899] via-[#A855F7] to-[#6366F1] flex items-center justify-center text-white shadow-xl shadow-[#EC4899]/25 border border-white/25">
                <Heart className="w-13 h-13 fill-white" />
              </div>
            ) : (
              <div className="relative w-32 h-32 rounded-[22px] overflow-hidden border border-[#D8B4FE]/30 shadow-xl">
                {mosaic.length === 4 ? (
                  <div className="grid grid-cols-2 grid-rows-2 w-full h-full">
                    {mosaic.map((src, i) => (
                      <img
                        key={`${src}-${i}`}
                        src={src}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ))}
                  </div>
                ) : (
                  <img
                    src={activePlaylist ? resolvePlaylistCover(activePlaylist) : DEFAULT_COVER_ART}
                    alt={activePlaylist?.name ?? 'Playlist'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
                {activePlaylist && (
                  <>
                    <button
                      type="button"
                      aria-label="Edit playlist artwork"
                      onClick={() => coverInputRef.current?.click()}
                      className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-black/65 backdrop-blur-md text-white flex items-center justify-center border border-white/25 hover:bg-black/80 transition-colors"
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

          <div className="flex-1 min-w-0 text-center sm:text-left space-y-2.5">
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
                  className="h-10 px-3.5 rounded-full glass-input text-sm text-white"
                  autoFocus
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-full faliz-glow-btn text-xs font-semibold text-white"
                >
                  Save
                </button>
                <button
                  type="button"
                  aria-label="Cancel rename"
                  onClick={() => setEditingName(false)}
                  className="w-9 h-9 rounded-full glass-circle-btn flex items-center justify-center text-[#C4B5FD]"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-white truncate">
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
                    className="w-8 h-8 rounded-full glass-circle-btn flex items-center justify-center text-[#E9D5FF] hover:text-white shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <p className="text-xs text-[#C4B5FD] font-mono-tabular">
              {activeTracks.length} {activeTracks.length === 1 ? 'song' : 'songs'} ·{' '}
              {formatDuration(activeDuration)}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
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
                    className="h-10 px-4 rounded-full glass-surface text-xs font-semibold text-white hover:bg-white/15 inline-flex items-center gap-1.5 transition-colors"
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
                  className="h-10 px-4 rounded-full glass-surface text-xs font-semibold text-white hover:bg-white/15 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tracks</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Searchable Add Tracks Drawer */}
        {pickerOpen && activePlaylist && (
          <div className="rounded-[24px] glass-surface-elevated p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-white">Add Local Tracks</p>
              <button
                type="button"
                onClick={() => {
                  setPickerOpen(false);
                  setPickerQuery('');
                }}
                className="px-3 py-1 rounded-full glass-surface text-xs text-[#E9D5FF] hover:text-white"
              >
                Done
              </button>
            </div>

            {tracks.length > 0 && (
              <div className="relative">
                <Search className="w-4 h-4 text-[#C4B5FD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder="Filter tracks to add..."
                  className="w-full h-10 pl-10 pr-4 rounded-full glass-input text-xs text-white placeholder:text-[#C4B5FD]/60"
                />
              </div>
            )}

            {tracks.length === 0 ? (
              <p className="text-xs text-[#C4B5FD] py-2">
                Import local music first to add songs.
              </p>
            ) : pickerFilteredTracks.length === 0 ? (
              <p className="text-xs text-[#C4B5FD] py-2">No matching tracks found.</p>
            ) : (
              <div className="max-h-60 overflow-y-auto divide-y divide-white/10">
                {pickerFilteredTracks.map((t) => {
                  const alreadyAdded = activePlaylist.trackIds.includes(t.id);
                  return (
                    <div key={t.id} className="flex items-center justify-between py-2 gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ArtworkTile
                          src={t.artworkDataUrl}
                          alt={t.title}
                          sizeClass="w-9 h-9"
                          radiusClass="rounded-lg"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">{t.title}</p>
                          <p className="text-[11px] text-[#C4B5FD] truncate">{t.artist}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void addTrackToPlaylist(activePlaylist.id, t.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1 shrink-0 transition-colors ${
                          alreadyAdded
                            ? 'glass-surface text-[#E9D5FF] hover:bg-white/15'
                            : 'faliz-glow-btn text-white'
                        }`}
                      >
                        {alreadyAdded ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Add Again</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tracks List */}
        {activeTracks.length === 0 ? (
          <div className="rounded-[24px] glass-surface p-8 text-center text-sm text-[#C4B5FD]">
            {activeId === 'favorites'
              ? 'Tap the heart icon on any song to build your Favorites playlist.'
              : 'This playlist is empty. Tap "Add Tracks" above to add songs.'}
          </div>
        ) : activeId === 'favorites' ? (
          <div className="space-y-1">
            {activeTracks.map((track) => {
              const isActive = currentTrack?.id === track.id;
              return (
                <SongRow
                  key={track.id}
                  track={track}
                  isActive={isActive}
                  isPlaying={isActive && isPlaying}
                  onPlay={() =>
                    void playTrack(
                      track.id,
                      activeTracks.map((t) => t.id),
                    )
                  }
                  onToggleFavorite={() => void toggleFavorite(track.id)}
                />
              );
            })}
          </div>
        ) : (
          <div className="space-y-1.5">
            {activeTracks.map((track, idx) => {
              const isActive = currentTrack?.id === track.id;
              return (
                <div
                  key={`${track.id}-${idx}`}
                  className={`flex items-center gap-3 rounded-[18px] px-3 py-2 transition-colors ${
                    isActive
                      ? 'glass-surface border-[#C084FC]/40'
                      : 'border border-transparent hover:bg-white/[0.065]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      void playTrack(
                        track.id,
                        activeTracks.map((t) => t.id),
                      )
                    }
                    className="flex-1 min-w-0 flex items-center gap-3 text-left min-h-[46px]"
                  >
                    <div className="relative shrink-0">
                      <ArtworkTile
                        src={track.artworkDataUrl}
                        alt={track.title}
                        sizeClass="w-11 h-11"
                        radiusClass="rounded-xl"
                        isPlaying={isActive && isPlaying}
                      />
                      {isActive && (
                        <div className="absolute inset-0 rounded-xl bg-black/45 flex items-center justify-center">
                          {isPlaying ? (
                            <PlayingEqualizerBars />
                          ) : (
                            <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                          )}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold truncate ${
                          isActive ? 'text-[#F0ABFC]' : 'text-white'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="text-xs text-[#C4B5FD] truncate">{track.artist}</p>
                    </div>
                  </button>

                  <span className="text-xs font-mono-tabular text-[#C4B5FD] hidden sm:inline shrink-0">
                    {formatDuration(track.duration)}
                  </span>

                  {activePlaylist && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        aria-label={isActive && isPlaying ? 'Pause' : 'Play'}
                        onClick={() =>
                          void playTrack(
                            track.id,
                            activeTracks.map((t) => t.id),
                          )
                        }
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-white mr-1 ${
                          isActive ? 'faliz-glow-btn' : 'glass-circle-btn'
                        }`}
                      >
                        {isActive && isPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-white" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                        )}
                      </button>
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
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Root Playlists Grid View
  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Playlists"
        backLabel="Back to Home"
        onBack={() => onNavigate?.('home')}
        rightSlot={
          <button
            type="button"
            aria-label="Create playlist"
            onClick={() => setCreatingOpen((prev) => !prev)}
            className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
          >
            <Plus className="w-5 h-5" />
          </button>
        }
      />

      {creatingOpen && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="rounded-[24px] glass-surface-elevated p-4 flex items-center gap-2.5"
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

      {/* Artwork-Led Playlist Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setCreatingOpen(true)}
          className="aspect-[4/5] rounded-[24px] faliz-glow-btn border border-white/30 p-4 flex flex-col items-center justify-center gap-3 text-center"
        >
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center">
            <Plus className="w-6 h-6 text-white" />
          </div>
          <span className="text-sm font-semibold text-white">Create Playlist</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveId('favorites')}
          className="relative aspect-[4/5] rounded-[24px] overflow-hidden border border-[#EC4899]/45 bg-gradient-to-br from-[#7C3AED] via-[#A855F7] to-[#EC4899] p-4 flex flex-col items-center justify-end text-center shadow-lg shadow-[#EC4899]/25 group"
        >
          <div className="my-auto w-16 h-16 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/30 group-hover:scale-105 transition-transform">
            <Heart className="w-8 h-8 text-white fill-white" />
          </div>
          <p className="text-sm font-bold text-white">Favorites</p>
          <p className="text-xs text-white/85 font-mono-tabular">
            {favoriteTracks.length} {favoriteTracks.length === 1 ? 'song' : 'songs'}
          </p>
        </button>

        {playlists.map((pl) => {
          const mosaic = resolvePlaylistMosaic(pl);
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => setActiveId(pl.id)}
              className="group relative aspect-[4/5] rounded-[24px] overflow-hidden border border-[#D8B4FE]/22 text-left shadow-lg"
            >
              {mosaic.length === 4 ? (
                <div className="grid grid-cols-2 grid-rows-2 absolute inset-0 w-full h-full group-hover:scale-105 transition-transform duration-300">
                  {mosaic.map((src, i) => (
                    <img
                      key={`${src}-${i}`}
                      src={src}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ))}
                </div>
              ) : (
                <img
                  src={resolvePlaylistCover(pl)}
                  alt={pl.name}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute bottom-3.5 left-3.5 right-3.5">
                <p className="text-sm font-bold text-white truncate">{pl.name}</p>
                <p className="text-xs text-[#E9D5FF] font-mono-tabular">
                  {pl.trackIds.length} {pl.trackIds.length === 1 ? 'song' : 'songs'}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Recently Played Playlists */}
      <section className="space-y-3">
        <SectionHeader title="Recently Played" />

        {recentlyPlayedPlaylists.length === 0 ? (
          <div className="rounded-[20px] glass-surface p-5 text-xs text-[#C4B5FD]">
            Play any custom playlist to see it appear in Recently Played.
          </div>
        ) : (
          <div className="space-y-1.5">
            {recentlyPlayedPlaylists.map((pl) => (
              <div
                key={pl.id}
                className="rounded-[18px] glass-surface px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.09] transition-colors"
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
                      {pl.trackIds.length} {pl.trackIds.length === 1 ? 'song' : 'songs'}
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
