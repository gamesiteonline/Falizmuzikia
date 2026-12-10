import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ChevronLeft,
  Folder,
  Heart,
  MoreHorizontal,
  Pause,
  Play,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type { DetailViewState, LibraryCategory, NavTab, SortField, SortOrder, Track } from '../types/music';
import { formatDuration } from '../utils/formatters';
import { ArtworkTile } from './ArtworkTile';
import { FileImportTrigger } from './FileImportTrigger';

interface LibraryScreenProps {
  focusSearchTrigger: number;
  initialCategory?: LibraryCategory;
  onNavigate: (tab: NavTab, options?: { playlistId?: string }) => void;
  onOpenDetail: (detail: DetailViewState) => void;
  onOpenPlaylistModal: (track: Track) => void;
  onInspectTrack: (track: Track) => void;
}

const PRIMARY_TABS: { id: LibraryCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'folders', label: 'Downloads' },
  { id: 'favorites', label: 'Liked Songs' },
  { id: 'albums', label: 'Albums' },
  { id: 'artists', label: 'Artists' },
  { id: 'genres', label: 'Genres' },
];

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  focusSearchTrigger,
  initialCategory,
  onNavigate,
  onOpenDetail,
  onOpenPlaylistModal,
  onInspectTrack,
}) => {
  const {
    tracks,
    playlists,
    currentTrack,
    isPlaying,
    playTrack,
    togglePlayPause,
    playPlaylist,
    toggleFavorite,
    enqueueNext,
    removeTrack,
  } = useMusic();

  const [category, setCategory] = useState<LibraryCategory>(initialCategory ?? 'all');
  const [sortField, setSortField] = useState<SortField>('title');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [sortPanelOpen, setSortPanelOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openMenuTrackId, setOpenMenuTrackId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (focusSearchTrigger > 0) {
      searchRef.current?.focus();
    }
  }, [focusSearchTrigger]);

  const sortTracks = (list: Track[]): Track[] => {
    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortField === 'artist') cmp = a.artist.localeCompare(b.artist);
      else if (sortField === 'album') cmp = a.album.localeCompare(b.album);
      else if (sortField === 'duration') cmp = a.duration - b.duration;
      else if (sortField === 'addedAt') cmp = a.addedAt - b.addedAt;
      else if (sortField === 'lastPlayedAt') cmp = (a.lastPlayedAt ?? 0) - (b.lastPlayedAt ?? 0);
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  };

  const searchedTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q),
    );
  }, [tracks, searchQuery]);

  const groupedCollections = useMemo(() => {
    if (
      category !== 'albums' &&
      category !== 'artists' &&
      category !== 'genres' &&
      category !== 'folders'
    ) {
      return [];
    }
    const map = new Map<string, Track[]>();
    for (const t of searchedTracks) {
      const key =
        category === 'albums'
          ? t.album
          : category === 'artists'
            ? t.artist
            : category === 'genres'
              ? t.genre
              : t.folderPath;
      const arr = map.get(key) ?? [];
      arr.push(t);
      map.set(key, arr);
    }
    return Array.from(map.entries())
      .map(([name, items]) => ({
        name,
        tracks: items,
        artwork: items.find((i) => i.artworkDataUrl)?.artworkDataUrl ?? null,
      }))
      .sort((a, b) =>
        sortOrder === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name),
      );
  }, [category, searchedTracks, sortOrder]);

  const displayedTracks = useMemo(() => {
    if (category === 'favorites') return sortTracks(searchedTracks.filter((t) => t.isFavorite));
    if (category === 'recent_added') {
      return [...searchedTracks].sort((a, b) =>
        sortOrder === 'asc' ? a.addedAt - b.addedAt : b.addedAt - a.addedAt,
      );
    }
    if (category === 'recent_played') {
      return [...searchedTracks]
        .filter((t) => t.lastPlayedAt !== null)
        .sort((a, b) =>
          sortOrder === 'asc'
            ? (a.lastPlayedAt ?? 0) - (b.lastPlayedAt ?? 0)
            : (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0),
        );
    }
    return sortTracks(searchedTracks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, searchedTracks, sortField, sortOrder]);

  return (
    <div className="space-y-4 pb-8">
      {/* Screen 2 Header: <- | My Music | Heart */}
      <header className="flex items-center justify-between gap-4 pt-1">
        <button
          type="button"
          aria-label="Back to Home"
          onClick={() => onNavigate('home')}
          className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h1 className="text-lg sm:text-xl font-semibold text-white">My Music</h1>

        <button
          type="button"
          aria-label="Favorites shortcut"
          onClick={() =>
            setCategory((prev) => (prev === 'favorites' ? 'all' : 'favorites'))
          }
          className={`w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center shrink-0 ${
            category === 'favorites' ? 'text-[#EC4899]' : 'text-white'
          }`}
        >
          <Heart className={`w-5 h-5 ${category === 'favorites' ? 'fill-[#EC4899]' : ''}`} />
        </button>
      </header>

      {/* Category Pills: All | Playlists | Downloads | Liked Songs ... */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {PRIMARY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all min-h-[38px] ${
                active
                  ? 'faliz-glow-btn text-white'
                  : 'glass-surface text-[#E9D5FF] hover:bg-white/[0.14]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search Bar + Sort Filter Icon */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#C4B5FD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search songs, artists, albums, genres..."
            className="w-full h-11 pl-10 pr-4 rounded-full glass-input text-sm text-white placeholder:text-[#C4B5FD]/70"
          />
        </div>

        <button
          type="button"
          aria-label="Sort and filter options"
          onClick={() => setSortPanelOpen((prev) => !prev)}
          className={`w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center shrink-0 ${
            sortPanelOpen ? 'text-[#A855F7]' : 'text-white'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Expandable Sort & Folder Import Bar */}
      {sortPanelOpen && (
        <div className="rounded-2xl glass-surface p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'title', label: 'Name' },
                { id: 'artist', label: 'Artist' },
                { id: 'album', label: 'Album' },
                { id: 'duration', label: 'Duration' },
              ] as { id: SortField; label: string }[]
            ).map((sf) => (
              <button
                key={sf.id}
                type="button"
                onClick={() => setSortField(sf.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                  sortField === sf.id ? 'bg-[#A855F7] text-white' : 'glass-surface text-[#C4B5FD]'
                }`}
              >
                {sf.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="px-3 py-1.5 rounded-full glass-surface text-xs text-white inline-flex items-center gap-1.5"
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
              <span>{sortOrder === 'asc' ? 'Asc' : 'Desc'}</span>
            </button>
          </div>
          <FileImportTrigger compact />
        </div>
      )}

      {/* List Content */}
      {tracks.length === 0 ? (
        <div className="rounded-3xl glass-surface p-8 text-center space-y-4">
          <p className="text-sm text-[#E9D5FF]">No local audio files imported yet.</p>
          <div className="flex justify-center">
            <FileImportTrigger />
          </div>
        </div>
      ) : category === 'playlists' ? (
        <div className="space-y-2.5">
          {playlists.length === 0 ? (
            <div className="rounded-3xl glass-surface p-8 text-center text-sm text-[#C4B5FD]">
              No playlists created yet. Open Playlists to create one.
            </div>
          ) : (
            playlists.map((pl) => (
              <div
                key={pl.id}
                className="rounded-2xl glass-surface px-4 py-3 flex items-center justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail({ type: 'playlist', id: pl.id })}
                  className="text-left min-w-0 flex-1"
                >
                  <p className="text-sm font-semibold text-white truncate">{pl.name}</p>
                  <p className="text-xs text-[#C4B5FD] font-mono-tabular">
                    {pl.trackIds.length} songs
                  </p>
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
            ))
          )}
        </div>
      ) : category === 'albums' ||
        category === 'artists' ||
        category === 'genres' ||
        category === 'folders' ? (
        <div className="space-y-2.5">
          {groupedCollections.map((group) => (
            <button
              key={group.name}
              type="button"
              onClick={() => {
                if (category === 'albums') onOpenDetail({ type: 'album', name: group.name });
                else if (category === 'artists') onOpenDetail({ type: 'artist', name: group.name });
                else if (category === 'genres') onOpenDetail({ type: 'genre', name: group.name });
                else onOpenDetail({ type: 'folder', name: group.name });
              }}
              className="w-full rounded-2xl glass-surface px-4 py-3 flex items-center justify-between gap-4 text-left hover:bg-white/[0.12] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                {category === 'folders' ? (
                  <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-[#C084FC] shrink-0">
                    <Folder className="w-5 h-5" />
                  </div>
                ) : (
                  <ArtworkTile
                    src={group.artwork}
                    alt={group.name}
                    sizeClass="w-12 h-12"
                    radiusClass={category === 'artists' ? 'rounded-full' : 'rounded-xl'}
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{group.name}</p>
                  <p className="text-xs text-[#C4B5FD] font-mono-tabular">
                    {group.tracks.length} track{group.tracks.length === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
              <span className="w-10 h-10 rounded-full glass-circle-btn flex items-center justify-center text-white shrink-0">
                <Play className="w-4 h-4 fill-white ml-0.5" />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-1.5">
          {displayedTracks.length === 0 ? (
            <div className="rounded-3xl glass-surface p-8 text-center text-sm text-[#C4B5FD]">
              No tracks match this filter or search query.
            </div>
          ) : (
            displayedTracks.map((track) => {
              const active = currentTrack?.id === track.id;
              const queueIds = displayedTracks.map((t) => t.id);

              return (
                <div
                  key={track.id}
                  className={`relative flex items-center gap-3 px-3 py-2 rounded-2xl transition-colors ${
                    active ? 'glass-surface' : 'hover:bg-white/[0.06]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      active ? togglePlayPause() : void playTrack(track.id, queueIds)
                    }
                    className="flex flex-1 min-w-0 items-center gap-3 text-left min-h-[46px]"
                  >
                    <ArtworkTile
                      src={track.artworkDataUrl}
                      alt={track.title}
                      sizeClass="w-12 h-12"
                      radiusClass="rounded-xl"
                      isPlaying={active && isPlaying}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">{track.title}</p>
                      <p className="text-xs text-[#C4B5FD] truncate mt-0.5">{track.artist}</p>
                    </div>
                  </button>

                  <span className="text-xs font-mono-tabular text-[#C4B5FD] shrink-0">
                    {formatDuration(track.duration)}
                  </span>

                  <button
                    type="button"
                    aria-label={active && isPlaying ? 'Pause' : 'Play'}
                    onClick={() =>
                      active ? togglePlayPause() : void playTrack(track.id, queueIds)
                    }
                    className="w-10 h-10 rounded-full glass-circle-btn flex items-center justify-center text-white shrink-0"
                  >
                    {active && isPlaying ? (
                      <Pause className="w-4 h-4 fill-white" />
                    ) : (
                      <Play className="w-4 h-4 fill-white ml-0.5" />
                    )}
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      aria-label="More options"
                      onClick={() =>
                        setOpenMenuTrackId((prev) => (prev === track.id ? null : track.id))
                      }
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[#C4B5FD] hover:text-white"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {openMenuTrackId === track.id && (
                      <>
                        <div
                          className="fixed inset-0 z-30"
                          onClick={() => setOpenMenuTrackId(null)}
                        />
                        <div className="absolute right-0 top-10 z-40 w-48 rounded-2xl glass-surface-elevated p-1.5 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuTrackId(null);
                              void toggleFavorite(track.id);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-white hover:bg-white/10"
                          >
                            {track.isFavorite ? 'Remove Favorite' : 'Add to Liked Songs'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuTrackId(null);
                              enqueueNext(track.id);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-white hover:bg-white/10"
                          >
                            Play Next
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuTrackId(null);
                              onOpenPlaylistModal(track);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-white hover:bg-white/10"
                          >
                            Add to Playlist
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuTrackId(null);
                              onOpenDetail({ type: 'album', name: track.album });
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-white hover:bg-white/10"
                          >
                            View Album
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuTrackId(null);
                              onOpenDetail({ type: 'artist', name: track.artist });
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-white hover:bg-white/10"
                          >
                            View Artist
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuTrackId(null);
                              onInspectTrack(track);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-white hover:bg-white/10"
                          >
                            Track Info
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuTrackId(null);
                              void removeTrack(track.id);
                            }}
                            className="w-full px-3 py-2.5 rounded-xl text-left text-rose-300 hover:bg-rose-500/15"
                          >
                            Remove from Library
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
