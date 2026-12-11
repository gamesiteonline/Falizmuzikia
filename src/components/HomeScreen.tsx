import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Disc3,
  Pause,
  Pencil,
  Play,
  Search,
  User,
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
import { DEFAULT_COVER_ART, HERO_BACKDROP_ART, formatDuration } from '../utils/formatters';
import { PlayingEqualizerBars, SectionHeader, SongRow } from './ui/GlassPrimitives';

interface HomeScreenProps {
  onNavigate: (
    tab: NavTab,
    options?: {
      focusSearch?: boolean;
      playlistId?: string;
      category?: LibraryCategory;
      settingsSection?: SettingsSubPage;
    },
  ) => void;
  onOpenDetail: (detail: DetailViewState) => void;
  onOpenProfileModal: () => void;
}

type HomeFilter = 'songs' | 'recent_played' | 'recent_added' | 'albums' | 'genres';

const HOME_FILTERS: { id: HomeFilter; label: string }[] = [
  { id: 'songs', label: 'Songs' },
  { id: 'recent_played', label: 'Recently Played' },
  { id: 'recent_added', label: 'Recently Added' },
  { id: 'albums', label: 'Albums' },
  { id: 'genres', label: 'Genres' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigate,
  onOpenDetail,
  onOpenProfileModal,
}) => {
  const {
    tracks,
    preferences,
    currentTrack,
    isPlaying,
    isLoadingLibrary,
    playTrack,
    togglePlayPause,
    toggleFavorite,
  } = useMusic();

  const [activeFilter, setActiveFilter] = useState<HomeFilter>('songs');
  const [sortField, setSortField] = useState<SortField>('title');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [sortOpen, setSortOpen] = useState(false);

  const sortedTracks = useMemo(() => {
    return [...tracks].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortField === 'artist') cmp = a.artist.localeCompare(b.artist);
      else if (sortField === 'album') cmp = a.album.localeCompare(b.album);
      else if (sortField === 'duration') cmp = a.duration - b.duration;
      else if (sortField === 'addedAt') cmp = a.addedAt - b.addedAt;
      else if (sortField === 'lastPlayedAt') cmp = (a.lastPlayedAt ?? 0) - (b.lastPlayedAt ?? 0);
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [tracks, sortField, sortOrder]);

  const recentlyPlayed = useMemo(
    () =>
      [...tracks]
        .filter((t) => t.lastPlayedAt !== null)
        .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0)),
    [tracks],
  );

  const recentlyAdded = useMemo(
    () => [...tracks].sort((a, b) => b.addedAt - a.addedAt),
    [tracks],
  );

  const albums = useMemo(() => {
    const map = new Map<string, Track[]>();
    for (const t of tracks) {
      const arr = map.get(t.album) ?? [];
      arr.push(t);
      map.set(t.album, arr);
    }
    return Array.from(map.entries()).map(([name, items]) => ({
      name,
      artist: items[0]?.artist ?? 'Unknown Artist',
      artwork: items.find((i) => i.artworkDataUrl)?.artworkDataUrl ?? null,
      tracks: items,
    }));
  }, [tracks]);

  const genres = useMemo(() => {
    const map = new Map<string, Track[]>();
    for (const t of tracks) {
      const arr = map.get(t.genre) ?? [];
      arr.push(t);
      map.set(t.genre, arr);
    }
    return Array.from(map.entries()).map(([name, items]) => ({
      name,
      artwork: items.find((i) => i.artworkDataUrl)?.artworkDataUrl ?? null,
      tracks: items,
    }));
  }, [tracks]);

  const featuredTrack = currentTrack ?? recentlyPlayed[0] ?? recentlyAdded[0] ?? null;

  const handleFeaturedPlay = () => {
    if (currentTrack && featuredTrack?.id === currentTrack.id) {
      togglePlayPause();
      return;
    }
    if (featuredTrack) {
      void playTrack(featuredTrack.id, tracks.map((t) => t.id));
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Bar: Profile Avatar + Search & Favorites */}
      <header className="flex items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={onOpenProfileModal}
          className="group flex items-center gap-3 text-left min-h-[44px]"
          aria-label="Edit listener profile"
        >
          {preferences.profileAvatarDataUrl ? (
            <img
              src={preferences.profileAvatarDataUrl}
              alt={`${preferences.profileName} avatar`}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border-2 border-[#C084FC]/60 shrink-0 shadow-md"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#A855F7] via-[#EC4899] to-[#3B82F6] flex items-center justify-center text-white font-bold text-base border-2 border-white/30 shrink-0 shadow-lg shadow-[#A855F7]/30">
              {preferences.profileName.charAt(0).toUpperCase() || <User className="w-5 h-5" />}
            </div>
          )}
          <div className="min-w-0">
            <span className="font-display text-sm font-bold tracking-tight text-white block whitespace-nowrap">
              FALIZ MUSIC
            </span>
            <span className="text-[11px] text-[#C4B5FD] font-mono-tabular block">
              {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            aria-label="Search music"
            onClick={() => onNavigate('library', { focusSearch: true })}
            className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
          >
            <Search className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Personalized Greeting */}
      <section className="space-y-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Hello, {preferences.profileName}!
          </h1>
          <button
            type="button"
            aria-label="Edit profile name"
            onClick={onOpenProfileModal}
            className="w-8 h-8 rounded-full glass-circle-btn flex items-center justify-center text-white/80 hover:text-white shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-sm text-[#C4B5FD]">Enjoy your favorite music</p>
      </section>

      {/* Interactive Category Filters */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Home categories">
        {HOME_FILTERS.map((f) => {
          const active = activeFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveFilter(f.id)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all min-h-[40px] ${
                active
                  ? 'faliz-glow-btn text-white'
                  : 'glass-surface text-[#E9D5FF] hover:bg-white/[0.14]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Featured Music Hero Card ("Feel the Music") */}
      <section className="relative overflow-hidden rounded-3xl glass-surface-elevated p-5 sm:p-7">
        <img
          src={featuredTrack?.artworkDataUrl || HERO_BACKDROP_ART}
          alt="Featured local audio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2E1065]/94 via-[#1E1B4B]/78 to-[#0F172A]/62 pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {featuredTrack && (
              <div className="hidden sm:block w-16 h-16 rounded-2xl overflow-hidden border border-white/25 shrink-0 shadow-lg">
                <img
                  src={featuredTrack.artworkDataUrl || DEFAULT_COVER_ART}
                  alt={featuredTrack.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-[#E9D5FF]">
                {featuredTrack ? (currentTrack ? 'Now Loaded' : 'Featured Local Track') : 'Offline Local Player'}
              </p>
              <h2 className="text-xl sm:text-3xl font-bold text-white leading-tight truncate">
                {featuredTrack ? featuredTrack.title : 'Feel the Music'}
              </h2>
              <p className="text-xs sm:text-sm text-[#C4B5FD] truncate">
                {featuredTrack
                  ? `${featuredTrack.artist} · ${featuredTrack.album} · ${formatDuration(featuredTrack.duration)}`
                  : 'Play. Relax. Enjoy — private, offline audio from your device'}
              </p>
            </div>
          </div>

          {featuredTrack ? (
            <button
              type="button"
              aria-label={currentTrack && isPlaying ? 'Pause featured track' : 'Play featured track'}
              onClick={handleFeaturedPlay}
              className="w-13 h-13 rounded-full faliz-glow-btn flex items-center justify-center text-white shrink-0"
            >
              {currentTrack && isPlaying ? (
                <Pause className="w-5 h-5 fill-white" />
              ) : (
                <Play className="w-5 h-5 fill-white ml-0.5" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('settings', { settingsSection: 'scan' })}
              className="px-5 py-2.5 rounded-full faliz-glow-btn text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 min-h-[44px]"
            >
              Scan Music
            </button>
          )}
        </div>
      </section>

      {/* Loading or Empty Local Library State */}
      {isLoadingLibrary ? (
        <section className="rounded-3xl glass-surface p-8 text-center space-y-3">
          <div className="w-8 h-8 mx-auto rounded-full border-2 border-[#A855F7] border-t-transparent animate-spin" />
          <p className="text-sm text-[#C4B5FD]">Loading local music database...</p>
        </section>
      ) : tracks.length === 0 ? (
        <section className="rounded-3xl glass-surface-elevated p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full glass-circle-btn flex items-center justify-center text-[#E9D5FF]">
            <Disc3 className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-lg font-bold text-white">Your offline library is empty</h3>
            <p className="text-xs sm:text-sm text-[#C4B5FD] leading-relaxed">
              Open Scan Music in Settings to select a local music folder or import audio files (MP3, FLAC, WAV, AAC, M4A, OGG).
            </p>
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate('settings', { settingsSection: 'scan' })}
              className="px-5 py-2.5 rounded-full faliz-glow-btn text-xs sm:text-sm font-semibold text-white min-h-[44px]"
            >
              Open Scan Music in Settings
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-8">
          {/* All Songs (exclusively shown when Songs tab is active) */}
          {activeFilter === 'songs' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                    All Songs
                  </h2>
                  <span className="text-xs text-[#C4B5FD] font-mono-tabular whitespace-nowrap">
                    {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Sort songs"
                  aria-expanded={sortOpen}
                  onClick={() => setSortOpen((prev) => !prev)}
                  className={`w-10 h-10 rounded-full glass-circle-btn flex items-center justify-center shrink-0 ${
                    sortOpen ? 'text-[#F0ABFC] border-[#E879F9]/50' : 'text-white'
                  }`}
                >
                  <ArrowUpDown className="w-4 h-4" />
                </button>
              </div>

              {sortOpen && (
                <div className="rounded-2xl glass-surface p-3 flex flex-wrap items-center gap-2">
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
                      className={`px-3 py-1.5 rounded-full text-xs font-medium min-h-[34px] transition-colors ${
                        sortField === sf.id
                          ? 'faliz-glow-btn text-white'
                          : 'glass-surface text-[#C4B5FD] hover:text-white'
                      }`}
                    >
                      {sf.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                    className="px-3 py-1.5 rounded-full glass-surface text-xs text-white inline-flex items-center gap-1.5 min-h-[34px] ml-auto"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <span>{sortOrder === 'asc' ? 'Ascending' : 'Descending'}</span>
                  </button>
                </div>
              )}

              <div className="space-y-1">
                {sortedTracks.map((track) => {
                  const active = currentTrack?.id === track.id;
                  const queueIds = sortedTracks.map((t) => t.id);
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
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Recently Played */}
          {activeFilter === 'recent_played' && (
            <section className="space-y-3">
              <SectionHeader
                title="Recently Played"
                actionLabel="See All >"
                onAction={() => onNavigate('library', { category: 'recent_played' })}
              />
              {recentlyPlayed.length === 0 ? (
                <div className="rounded-2xl glass-surface p-5 text-xs text-[#C4B5FD]">
                  Play any song in your library to see it appear in Recently Played.
                </div>
              ) : (
                <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3.5">
                  {recentlyPlayed.slice(0, 6).map((t) => {
                    const active = currentTrack?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => void playTrack(t.id, recentlyPlayed.map((x) => x.id))}
                        className="group text-left space-y-2"
                      >
                        <div className="relative aspect-square rounded-2xl overflow-hidden border border-white/20 shadow-lg">
                          <img
                            src={t.artworkDataUrl || DEFAULT_COVER_ART}
                            alt={t.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div
                            className={`absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent transition-opacity ${
                              active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                          />
                          <div
                            className={`absolute bottom-2 right-2 w-9 h-9 rounded-full faliz-glow-btn flex items-center justify-center text-white transition-all ${
                              active ? 'opacity-100 scale-100' : 'opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100'
                            }`}
                          >
                            {active && isPlaying ? (
                              <PlayingEqualizerBars />
                            ) : (
                              <Play className="w-4 h-4 fill-white ml-0.5" />
                            )}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-white truncate">
                            {t.title}
                          </p>
                          <p className="text-[11px] text-[#C4B5FD] truncate">{t.artist}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Recently Added */}
          {activeFilter === 'recent_added' && (
            <section className="space-y-3">
              <SectionHeader
                title="Recently Added"
                actionLabel="See All >"
                onAction={() => onNavigate('library', { category: 'recent_added' })}
              />
              <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3.5">
                {recentlyAdded.slice(0, 6).map((t) => {
                  const active = currentTrack?.id === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => void playTrack(t.id, recentlyAdded.map((x) => x.id))}
                      className="group text-left space-y-2"
                    >
                      <div className="relative aspect-square rounded-2xl overflow-hidden border border-white/20 shadow-lg">
                        <img
                          src={t.artworkDataUrl || DEFAULT_COVER_ART}
                          alt={t.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div
                          className={`absolute bottom-2 right-2 w-9 h-9 rounded-full faliz-glow-btn flex items-center justify-center text-white transition-all ${
                            active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          {active && isPlaying ? (
                            <PlayingEqualizerBars />
                          ) : (
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          )}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-white truncate">
                          {t.title}
                        </p>
                        <p className="text-[11px] text-[#C4B5FD] truncate">{t.album}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Albums */}
          {activeFilter === 'albums' && albums.length > 0 && (
            <section className="space-y-3">
              <SectionHeader
                title="Albums"
                actionLabel="See All >"
                onAction={() => onNavigate('library', { category: 'albums' })}
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
                {albums.slice(0, 5).map((album) => (
                  <button
                    key={album.name}
                    type="button"
                    onClick={() => onOpenDetail({ type: 'album', name: album.name })}
                    className="group rounded-2xl glass-surface p-2.5 text-left hover:bg-white/[0.12] transition-colors space-y-2.5"
                  >
                    <div className="aspect-square rounded-xl overflow-hidden border border-white/15">
                      <img
                        src={album.artwork || DEFAULT_COVER_ART}
                        alt={album.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-white truncate">
                        {album.name}
                      </p>
                      <p className="text-[11px] text-[#C4B5FD] truncate">
                        {album.artist} · {album.tracks.length} {album.tracks.length === 1 ? 'track' : 'tracks'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Browse by Genre */}
          {activeFilter === 'genres' && genres.length > 0 && (
            <section className="space-y-3">
              <SectionHeader
                title="Browse by Genre"
                actionLabel="See All >"
                onAction={() => onNavigate('library', { category: 'genres' })}
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {genres.slice(0, 4).map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => onOpenDetail({ type: 'genre', name: g.name })}
                    className="rounded-2xl glass-surface p-4 flex items-center gap-3 text-left hover:bg-white/[0.14] transition-colors"
                  >
                    <img
                      src={g.artwork || DEFAULT_COVER_ART}
                      alt={g.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover border border-white/15 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{g.name}</p>
                      <p className="text-xs text-[#C4B5FD] font-mono-tabular mt-0.5">
                        {g.tracks.length} {g.tracks.length === 1 ? 'track' : 'tracks'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

        </div>
      )}
    </div>
  );
};
