import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Folder,
  Heart,
  Play,
  Search,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type {
  DetailViewState,
  LibraryCategory,
  NavTab,
  SettingsSubPage,
  SortField,
  SortOrder,
  Track,
} from '../types/music';
import { formatDuration } from '../utils/formatters';
import { ArtworkTile } from './ArtworkTile';
import { PageHeader, SongRow } from './ui/GlassPrimitives';

interface LibraryScreenProps {
  focusSearchTrigger: number;
  initialCategory?: LibraryCategory;
  onNavigate: (
    tab: NavTab,
    options?: { playlistId?: string; settingsSection?: SettingsSubPage },
  ) => void;
  onOpenDetail: (detail: DetailViewState) => void;
  onOpenPlaylistModal: (track: Track) => void;
  onInspectTrack: (track: Track) => void;
}

const PRIMARY_TABS: { id: LibraryCategory; label: string }[] = [
  { id: 'all', label: 'All Songs' },
  { id: 'albums', label: 'Albums' },
  { id: 'artists', label: 'Artists' },
  { id: 'playlists', label: 'Playlists' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'genres', label: 'Genres' },
  { id: 'folders', label: 'Folders' },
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
  const [actionTrack, setActionTrack] = useState<Track | null>(null);
  const [isHeaderCollapsed, setIsHeaderCollapsed] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (focusSearchTrigger > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      searchRef.current?.focus();
    }
  }, [focusSearchTrigger]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsHeaderCollapsed(!entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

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
        totalDuration: items.reduce((sum, x) => sum + x.duration, 0),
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

  const pageTitle =
    category === 'recent_played'
      ? 'Recently Played'
      : category === 'recent_added'
        ? 'Recently Added'
        : 'My Music';

  return (
    <div className="space-y-4 pb-8">
      {/* Collapsing Header Region: Title + Search Bar scroll away smoothly */}
      <div
        className={`space-y-4 transition-opacity duration-200 ${
          isHeaderCollapsed ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <PageHeader
          title={pageTitle}
          onBack={() => onNavigate('home')}
          backLabel="Back to Home"
          rightSlot={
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
          }
        />

        {/* Search Bar + Sort Filter */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#C4B5FD] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs, artists, albums, genres..."
              className="w-full h-11 pl-10 pr-10 rounded-full glass-input text-sm text-white placeholder:text-[#C4B5FD]/70"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#C4B5FD] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            aria-label="Sort and filter options"
            aria-expanded={sortPanelOpen}
            onClick={() => setSortPanelOpen((prev) => !prev)}
            className={`w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center shrink-0 ${
              sortPanelOpen ? 'text-[#E879F9] border-[#E879F9]/50' : 'text-white'
            }`}
          >
            <ArrowDownUp className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sentinel marking where Title + Search scroll out of view */}
      <div ref={sentinelRef} className="h-px w-full -my-2 pointer-events-none" aria-hidden="true" />

      {/* Sticky Category Filter Tabs — stays visible on scroll */}
      <div
        className={`sticky top-0 z-20 py-2 transition-colors duration-200 ${
          isHeaderCollapsed
            ? '-mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10 bg-[#160C3D]/85 backdrop-blur-2xl border-b border-[#D8B4FE]/20 shadow-lg shadow-black/35'
            : 'border-b border-transparent'
        }`}
      >
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar"
          role="tablist"
          aria-label="Library categories"
        >
          {PRIMARY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all min-h-[40px] ${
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
      </div>

      {/* Expandable Sort & Folder Import Panel */}
      {sortPanelOpen && (
        <div className="rounded-2xl glass-surface p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'title', label: 'Name' },
                { id: 'artist', label: 'Artist' },
                { id: 'album', label: 'Album' },
                { id: 'duration', label: 'Duration' },
                { id: 'addedAt', label: 'Added' },
              ] as { id: SortField; label: string }[]
            ).map((sf) => (
              <button
                key={sf.id}
                type="button"
                onClick={() => setSortField(sf.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium min-h-[34px] ${
                  sortField === sf.id ? 'faliz-glow-btn text-white' : 'glass-surface text-[#C4B5FD]'
                }`}
              >
                {sf.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="px-3 py-1.5 rounded-full glass-surface text-xs text-white inline-flex items-center gap-1.5 min-h-[34px]"
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
              <span>{sortOrder === 'asc' ? 'Ascending' : 'Descending'}</span>
            </button>
          </div>
        </div>
      )}

      {/* List / Collection Content */}
      {tracks.length === 0 ? (
        <div className="rounded-3xl glass-surface p-8 text-center space-y-4">
          <p className="text-sm text-[#E9D5FF]">
            No local audio files imported yet. Use Scan Music in Settings to import songs.
          </p>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate('settings', { settingsSection: 'scan' })}
              className="px-5 py-2.5 rounded-full faliz-glow-btn text-xs sm:text-sm font-semibold text-white min-h-[44px]"
            >
              Open Scan Music in Settings
            </button>
          </div>
        </div>
      ) : category === 'playlists' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {playlists.length === 0 ? (
            <div className="sm:col-span-2 rounded-3xl glass-surface p-8 text-center text-sm text-[#C4B5FD]">
              No playlists created yet. Open Playlists to create your first mix.
            </div>
          ) : (
            playlists.map((pl) => (
              <div
                key={pl.id}
                className="rounded-2xl glass-surface px-4 py-3 flex items-center justify-between gap-4 hover:bg-white/[0.11] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail({ type: 'playlist', id: pl.id })}
                  className="text-left min-w-0 flex-1 min-h-[44px]"
                >
                  <p className="text-sm font-semibold text-white truncate">{pl.name}</p>
                  <p className="text-xs text-[#C4B5FD] font-mono-tabular">
                    {pl.trackIds.length} {pl.trackIds.length === 1 ? 'song' : 'songs'}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              <div className="flex items-center gap-3.5 min-w-0">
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
                    {group.tracks.length} {group.tracks.length === 1 ? 'track' : 'tracks'} ·{' '}
                    {formatDuration(group.totalDuration)}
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
        <div className="space-y-1">
          {displayedTracks.length === 0 ? (
            <div className="rounded-3xl glass-surface p-8 text-center text-sm text-[#C4B5FD]">
              {category === 'favorites'
                ? 'No liked songs yet. Tap the heart on any song to save it here.'
                : 'No tracks match this filter or search query.'}
            </div>
          ) : (
            displayedTracks.map((track) => {
              const active = currentTrack?.id === track.id;
              const queueIds = displayedTracks.map((t) => t.id);

              return (
                <SongRow
                  key={track.id}
                  track={track}
                  isActive={active}
                  isPlaying={isPlaying}
                  subtitle={`${track.artist} · ${track.album}`}
                  onPlay={() =>
                    active ? togglePlayPause() : void playTrack(track.id, queueIds)
                  }
                  onToggleFavorite={() => void toggleFavorite(track.id)}
                  onOpenMenu={() => setActionTrack(track)}
                />
              );
            })
          )}
        </div>
      )}

      {/* Viewport-Safe Context Action Bottom Sheet / Modal */}
      {actionTrack && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActionTrack(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl glass-surface-elevated p-5 space-y-4"
          >
            <div className="w-10 h-1 bg-white/25 rounded-full mx-auto sm:hidden" />

            <div className="flex items-center gap-3 pb-3 border-b border-white/10">
              <ArtworkTile
                src={actionTrack.artworkDataUrl}
                alt={actionTrack.title}
                sizeClass="w-12 h-12"
                radiusClass="rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white truncate">{actionTrack.title}</p>
                <p className="text-xs text-[#C4B5FD] truncate">
                  {actionTrack.artist} · {actionTrack.album}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setActionTrack(null)}
                className="w-9 h-9 rounded-full glass-circle-btn flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1 text-sm">
              <button
                type="button"
                onClick={() => {
                  const id = actionTrack.id;
                  setActionTrack(null);
                  void toggleFavorite(id);
                }}
                className="w-full px-4 py-3 rounded-xl text-left text-white hover:bg-white/10 transition-colors"
              >
                {actionTrack.isFavorite ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = actionTrack.id;
                  setActionTrack(null);
                  enqueueNext(id);
                }}
                className="w-full px-4 py-3 rounded-xl text-left text-white hover:bg-white/10 transition-colors"
              >
                Play Next
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = actionTrack;
                  setActionTrack(null);
                  onOpenPlaylistModal(t);
                }}
                className="w-full px-4 py-3 rounded-xl text-left text-white hover:bg-white/10 transition-colors"
              >
                Add to Playlist
              </button>
              <button
                type="button"
                onClick={() => {
                  const album = actionTrack.album;
                  setActionTrack(null);
                  onOpenDetail({ type: 'album', name: album });
                }}
                className="w-full px-4 py-3 rounded-xl text-left text-white hover:bg-white/10 transition-colors"
              >
                View Album
              </button>
              <button
                type="button"
                onClick={() => {
                  const artist = actionTrack.artist;
                  setActionTrack(null);
                  onOpenDetail({ type: 'artist', name: artist });
                }}
                className="w-full px-4 py-3 rounded-xl text-left text-white hover:bg-white/10 transition-colors"
              >
                View Artist
              </button>
              <button
                type="button"
                onClick={() => {
                  const t = actionTrack;
                  setActionTrack(null);
                  onInspectTrack(t);
                }}
                className="w-full px-4 py-3 rounded-xl text-left text-white hover:bg-white/10 transition-colors"
              >
                Track Info
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = actionTrack.id;
                  setActionTrack(null);
                  void removeTrack(id);
                }}
                className="w-full px-4 py-3 rounded-xl text-left text-rose-300 hover:bg-rose-500/15 transition-colors"
              >
                Remove from Library
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
