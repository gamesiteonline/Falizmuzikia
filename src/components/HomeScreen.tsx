import React, { useMemo, useState } from 'react';
import {
  Disc3,
  Heart,
  Pencil,
  Play,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type { DetailViewState, LibraryCategory, NavTab, Track } from '../types/music';
import { DEFAULT_COVER_ART, HERO_BACKDROP_ART, formatDuration } from '../utils/formatters';
import { FileImportTrigger } from './FileImportTrigger';

interface HomeScreenProps {
  onNavigate: (
    tab: NavTab,
    options?: {
      focusSearch?: boolean;
      playlistId?: string;
      category?: LibraryCategory;
    },
  ) => void;
  onOpenDetail: (detail: DetailViewState) => void;
  onOpenProfileModal: () => void;
}

type HomeFilter = 'all' | 'recent_played' | 'recent_added' | 'albums' | 'genres';

const HOME_FILTERS: { id: HomeFilter; label: string }[] = [
  { id: 'all', label: 'All' },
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
    playlists,
    preferences,
    currentTrack,
    isLoadingLibrary,
    playTrack,
    togglePlayPause,
  } = useMusic();

  const [activeFilter, setActiveFilter] = useState<HomeFilter>('all');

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

  const artists = useMemo(() => {
    const map = new Map<string, Track[]>();
    for (const t of tracks) {
      const arr = map.get(t.artist) ?? [];
      arr.push(t);
      map.set(t.artist, arr);
    }
    return Array.from(map.entries()).map(([name, items]) => ({
      name,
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

  const favoriteTracks = useMemo(() => tracks.filter((t) => t.isFavorite), [tracks]);

  const featuredTrack = currentTrack ?? recentlyPlayed[0] ?? recentlyAdded[0] ?? null;

  const handleFeaturedPlay = () => {
    if (currentTrack) {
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
              className="w-11 h-11 rounded-full object-cover border-2 border-[#C084FC]/60 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#A855F7] via-[#EC4899] to-[#3B82F6] flex items-center justify-center text-white font-bold text-base border-2 border-white/30 shrink-0 shadow-lg shadow-[#A855F7]/30">
              {preferences.profileName.charAt(0).toUpperCase() || <User className="w-5 h-5" />}
            </div>
          )}
          <span className="text-xs font-semibold tracking-wide text-[#E9D5FF] group-hover:text-white transition-colors">
            FALIZ MUSIC
          </span>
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
          <button
            type="button"
            aria-label="Favorites"
            onClick={() => onNavigate('library', { category: 'favorites' })}
            className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
          >
            <Heart className="w-5 h-5" />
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
            className="w-8 h-8 rounded-full glass-circle-btn flex items-center justify-center text-white/75 hover:text-white shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-sm text-[#C4B5FD]">Enjoy your favorite music</p>
      </section>

      {/* Category Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {HOME_FILTERS.map((f) => {
          const active = activeFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all min-h-[38px] ${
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
      <section className="relative overflow-hidden rounded-3xl glass-surface-elevated p-5 sm:p-6">
        <img
          src={featuredTrack?.artworkDataUrl || HERO_BACKDROP_ART}
          alt="Featured local audio"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2E1065]/92 via-[#1E1B4B]/75 to-[#0F172A]/60 pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-medium text-[#E9D5FF] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#EC4899]" />
              <span>{featuredTrack ? 'Featured Local Track' : 'Offline Local Player'}</span>
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight truncate">
              {featuredTrack ? featuredTrack.title : 'Feel the Music'}
            </h2>
            <p className="text-xs sm:text-sm text-[#C4B5FD] truncate">
              {featuredTrack
                ? `${featuredTrack.artist} · ${featuredTrack.album} · ${formatDuration(featuredTrack.duration)}`
                : 'Play. Relax. Enjoy — 100% local audio on your device'}
            </p>
          </div>

          {featuredTrack ? (
            <button
              type="button"
              aria-label="Play featured track"
              onClick={handleFeaturedPlay}
              className="w-13 h-13 rounded-full faliz-glow-btn flex items-center justify-center text-white shrink-0"
            >
              <Play className="w-5 h-5 fill-white ml-0.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="px-4 py-2.5 rounded-full faliz-glow-btn text-xs font-semibold text-white whitespace-nowrap shrink-0 min-h-[42px]"
            >
              Add Music
            </button>
          )}
        </div>
      </section>

      {/* Loading or Empty Local Library State */}
      {isLoadingLibrary ? (
        <section className="rounded-3xl glass-surface p-8 text-center text-sm text-[#C4B5FD]">
          Loading local music database...
        </section>
      ) : tracks.length === 0 ? (
        <section className="rounded-3xl glass-surface-elevated p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full glass-circle-btn flex items-center justify-center text-[#E9D5FF]">
            <Disc3 className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-lg font-bold text-white">No local music found yet</h3>
            <p className="text-xs sm:text-sm text-[#C4B5FD] leading-relaxed">
              Grant folder access or import local audio files (MP3, FLAC, WAV, AAC, M4A, OGG) to populate your Recently Played, Recently Added, Albums, and Artists.
            </p>
          </div>
          <div className="flex justify-center">
            <FileImportTrigger />
          </div>
        </section>
      ) : (
        <div className="space-y-7">
          {/* Recently Played Horizontal Album/Track Cards */}
          {(activeFilter === 'all' || activeFilter === 'recent_played') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base sm:text-lg font-bold text-white">Recently Played</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('library', { category: 'recent_played' })}
                  className="text-xs font-medium text-[#C4B5FD] hover:text-white min-h-[36px] px-2"
                >
                  See All &gt;
                </button>
              </div>
              {recentlyPlayed.length === 0 ? (
                <div className="rounded-2xl glass-surface p-5 text-xs text-[#C4B5FD]">
                  Play any track in your library to populate Recently Played.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {recentlyPlayed.slice(0, 6).map((t) => (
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
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{t.title}</p>
                        <p className="text-[11px] text-[#C4B5FD] truncate">{t.artist}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Recently Added Album/Track Cards */}
          {(activeFilter === 'all' || activeFilter === 'recent_added') && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base sm:text-lg font-bold text-white">Recently Added</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('library', { category: 'recent_added' })}
                  className="text-xs font-medium text-[#C4B5FD] hover:text-white min-h-[36px] px-2"
                >
                  See All &gt;
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {recentlyAdded.slice(0, 6).map((t) => (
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
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{t.title}</p>
                      <p className="text-[11px] text-[#C4B5FD] truncate">{t.album}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Albums Browse Section */}
          {(activeFilter === 'all' || activeFilter === 'albums') && albums.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base sm:text-lg font-bold text-white">Albums</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('library', { category: 'albums' })}
                  className="text-xs font-medium text-[#C4B5FD] hover:text-white min-h-[36px] px-2"
                >
                  See All &gt;
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {albums.slice(0, 5).map((album) => (
                  <button
                    key={album.name}
                    type="button"
                    onClick={() => onOpenDetail({ type: 'album', name: album.name })}
                    className="rounded-2xl glass-surface p-2.5 text-left hover:bg-white/[0.12] transition-colors space-y-2"
                  >
                    <div className="aspect-square rounded-xl overflow-hidden border border-white/15">
                      <img
                        src={album.artwork || DEFAULT_COVER_ART}
                        alt={album.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{album.name}</p>
                      <p className="text-[11px] text-[#C4B5FD] truncate">
                        {album.artist} · {album.tracks.length} tracks
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Genres Section */}
          {(activeFilter === 'all' || activeFilter === 'genres') && genres.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base sm:text-lg font-bold text-white">Genres</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('library', { category: 'genres' })}
                  className="text-xs font-medium text-[#C4B5FD] hover:text-white min-h-[36px] px-2"
                >
                  See All &gt;
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {genres.slice(0, 4).map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => onOpenDetail({ type: 'genre', name: g.name })}
                    className="rounded-2xl glass-surface p-4 text-left hover:bg-white/[0.14] transition-colors"
                  >
                    <p className="text-sm font-semibold text-white truncate">{g.name}</p>
                    <p className="text-xs text-[#C4B5FD] font-mono-tabular mt-0.5">
                      {g.tracks.length} track{g.tracks.length === 1 ? '' : 's'}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Artists & Favorite Collections */}
          {activeFilter === 'all' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">Artists</h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('library', { category: 'artists' })}
                    className="text-xs font-medium text-[#C4B5FD] hover:text-white"
                  >
                    See All &gt;
                  </button>
                </div>
                <div className="flex items-center gap-3 overflow-x-auto pb-1">
                  {artists.slice(0, 6).map((artist) => (
                    <button
                      key={artist.name}
                      type="button"
                      onClick={() => onOpenDetail({ type: 'artist', name: artist.name })}
                      className="shrink-0 w-24 text-center space-y-1.5"
                    >
                      <div className="w-20 h-20 mx-auto rounded-full overflow-hidden border-2 border-[#C084FC]/45">
                        <img
                          src={artist.artwork || DEFAULT_COVER_ART}
                          alt={artist.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="text-xs font-medium text-white truncate">{artist.name}</p>
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">Favorite Collections</h3>
                  <button
                    type="button"
                    onClick={() => onNavigate('playlists')}
                    className="text-xs font-medium text-[#C4B5FD] hover:text-white"
                  >
                    Playlists &gt;
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('library', { category: 'favorites' })}
                    className="rounded-2xl glass-surface p-4 text-left hover:bg-white/[0.14] transition-colors"
                  >
                    <p className="text-sm font-semibold text-white">Liked Songs</p>
                    <p className="text-xs text-[#C4B5FD] font-mono-tabular mt-0.5">
                      {favoriteTracks.length} track{favoriteTracks.length === 1 ? '' : 's'}
                    </p>
                  </button>
                  {playlists.slice(0, 1).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => onOpenDetail({ type: 'playlist', id: pl.id })}
                      className="rounded-2xl glass-surface p-4 text-left hover:bg-white/[0.14] transition-colors"
                    >
                      <p className="text-sm font-semibold text-white truncate">{pl.name}</p>
                      <p className="text-xs text-[#C4B5FD] font-mono-tabular mt-0.5">
                        {pl.trackIds.length} track{pl.trackIds.length === 1 ? '' : 's'}
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          <div className="pt-1">
            <FileImportTrigger compact />
          </div>
        </div>
      )}
    </div>
  );
};
