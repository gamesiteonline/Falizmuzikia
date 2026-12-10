import React, { useMemo } from 'react';
import {
  ChevronLeft,
  Disc3,
  Heart,
  MoreVertical,
  Pause,
  Play,
  Shuffle,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type { DetailViewState, Track } from '../types/music';
import { DEFAULT_COVER_ART, formatDuration } from '../utils/formatters';
import { ArtworkTile } from './ArtworkTile';

interface CollectionDetailViewProps {
  detail: Exclude<DetailViewState, null>;
  onBack: () => void;
  onOpenDetail: (next: DetailViewState) => void;
}

export const CollectionDetailView: React.FC<CollectionDetailViewProps> = ({
  detail,
  onBack,
  onOpenDetail,
}) => {
  const {
    tracks,
    playlists,
    currentTrack,
    isPlaying,
    playTrack,
    togglePlayPause,
    toggleFavorite,
  } = useMusic();

  const resolved = useMemo(() => {
    if (detail.type === 'artist') {
      const list = tracks.filter((t) => t.artist === detail.name);
      const albumMap = new Map<string, Track[]>();
      for (const t of list) {
        const arr = albumMap.get(t.album) ?? [];
        arr.push(t);
        albumMap.set(t.album, arr);
      }
      const albums = Array.from(albumMap.entries()).map(([name, items]) => ({
        name,
        artwork: items.find((i) => i.artworkDataUrl)?.artworkDataUrl ?? null,
        tracks: items,
      }));
      const topTracks = [...list].sort((a, b) => b.playCount - a.playCount);
      return {
        headerLabel: 'Artist',
        title: detail.name,
        subtitle: `${list.length} Track${list.length === 1 ? '' : 's'}`,
        artwork: list.find((t) => t.artworkDataUrl)?.artworkDataUrl ?? null,
        circularArtwork: true,
        tracks: topTracks,
        albums,
        artistName: null as string | null,
      };
    }

    if (detail.type === 'album') {
      const list = [...tracks.filter((t) => t.album === detail.name)].sort(
        (a, b) => (a.trackNumber || 999) - (b.trackNumber || 999),
      );
      const totalDuration = list.reduce((s, t) => s + t.duration, 0);
      const primaryArtist = list[0]?.artist ?? 'Unknown Artist';
      const formats = Array.from(new Set(list.map((t) => t.extension))).join(' · ');
      return {
        headerLabel: 'Album',
        title: detail.name,
        subtitle: `${list.length} Track${list.length === 1 ? '' : 's'} · ${formatDuration(totalDuration)}${formats ? ` · ${formats}` : ''}`,
        artwork: list.find((t) => t.artworkDataUrl)?.artworkDataUrl ?? null,
        circularArtwork: false,
        tracks: list,
        albums: [] as { name: string; artwork: string | null; tracks: Track[] }[],
        artistName: primaryArtist,
      };
    }

    if (detail.type === 'genre') {
      const list = tracks.filter((t) => t.genre === detail.name);
      const totalDuration = list.reduce((s, t) => s + t.duration, 0);
      return {
        headerLabel: 'Genre',
        title: detail.name,
        subtitle: `${list.length} Track${list.length === 1 ? '' : 's'} · ${formatDuration(totalDuration)}`,
        artwork: list.find((t) => t.artworkDataUrl)?.artworkDataUrl ?? null,
        circularArtwork: false,
        tracks: list,
        albums: [] as { name: string; artwork: string | null; tracks: Track[] }[],
        artistName: null as string | null,
      };
    }

    if (detail.type === 'folder') {
      const list = tracks.filter((t) => t.folderPath === detail.name);
      const totalDuration = list.reduce((s, t) => s + t.duration, 0);
      return {
        headerLabel: 'Folder',
        title: detail.name,
        subtitle: `${list.length} Track${list.length === 1 ? '' : 's'} · ${formatDuration(totalDuration)}`,
        artwork: list.find((t) => t.artworkDataUrl)?.artworkDataUrl ?? null,
        circularArtwork: false,
        tracks: list,
        albums: [] as { name: string; artwork: string | null; tracks: Track[] }[],
        artistName: null as string | null,
      };
    }

    // Playlist detail fallback
    const pl = playlists.find((p) => p.id === detail.id);
    const list = pl
      ? pl.trackIds
          .map((id) => tracks.find((t) => t.id === id))
          .filter((t): t is Track => Boolean(t))
      : [];
    const totalDuration = list.reduce((s, t) => s + t.duration, 0);
    return {
      headerLabel: 'Playlist',
      title: pl?.name ?? 'Playlist',
      subtitle: `${list.length} Track${list.length === 1 ? '' : 's'} · ${formatDuration(totalDuration)}`,
      artwork: pl?.coverImageDataUrl || list.find((t) => t.artworkDataUrl)?.artworkDataUrl || null,
      circularArtwork: false,
      tracks: list,
      albums: [] as { name: string; artwork: string | null; tracks: Track[] }[],
      artistName: null as string | null,
    };
  }, [detail, tracks, playlists]);

  const queueIds = resolved.tracks.map((t) => t.id);

  const handlePlayAll = () => {
    if (resolved.tracks.length === 0) return;
    void playTrack(resolved.tracks[0].id, queueIds);
  };

  const handleShuffle = () => {
    if (resolved.tracks.length === 0) return;
    const shuffled = [...queueIds].sort(() => Math.random() - 0.5);
    void playTrack(shuffled[0], shuffled);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Screen 4 Header */}
      <header className="flex items-center justify-between gap-4 pt-1">
        <button
          type="button"
          aria-label="Back"
          onClick={onBack}
          className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h1 className="text-lg font-semibold text-white">{resolved.headerLabel}</h1>

        <button
          type="button"
          aria-label="Play collection"
          onClick={handlePlayAll}
          className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </header>

      {/* Hero Artwork + Title + Play & Shuffle Buttons */}
      <section className="flex flex-col items-center text-center space-y-4">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-full bg-gradient-to-tr from-[#A855F7]/35 via-[#EC4899]/25 to-[#3B82F6]/35 blur-xl pointer-events-none"
          />
          <div
            className={`relative w-44 h-44 sm:w-52 sm:h-52 overflow-hidden border-2 border-[#C084FC]/50 shadow-2xl ${
              resolved.circularArtwork ? 'rounded-full' : 'rounded-3xl'
            }`}
          >
            <img
              src={resolved.artwork || DEFAULT_COVER_ART}
              alt={resolved.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="space-y-1 max-w-md">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">{resolved.title}</h2>
          {resolved.artistName && (
            <button
              type="button"
              onClick={() =>
                onOpenDetail({ type: 'artist', name: resolved.artistName! })
              }
              className="text-sm font-medium text-[#E9D5FF] hover:text-white underline-offset-4 hover:underline"
            >
              {resolved.artistName}
            </button>
          )}
          <p className="text-xs text-[#C4B5FD] font-mono-tabular">{resolved.subtitle}</p>
        </div>

        <div className="flex items-center justify-center gap-3 w-full max-w-sm">
          <button
            type="button"
            disabled={resolved.tracks.length === 0}
            onClick={handlePlayAll}
            className="flex-1 h-11 rounded-full faliz-glow-btn text-sm font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-45"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Play</span>
          </button>

          <button
            type="button"
            disabled={resolved.tracks.length === 0}
            onClick={handleShuffle}
            className="flex-1 h-11 rounded-full glass-surface text-sm font-semibold text-white hover:bg-white/[0.15] inline-flex items-center justify-center gap-2 disabled:opacity-45"
          >
            <Shuffle className="w-4 h-4" />
            <span>Shuffle</span>
          </button>
        </div>
      </section>

      {/* Artist's Albums Horizontal Row */}
      {resolved.albums.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Albums</h3>
            <span className="text-xs text-[#C4B5FD] font-mono-tabular">
              {resolved.albums.length} Album{resolved.albums.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {resolved.albums.map((alb) => (
              <button
                key={alb.name}
                type="button"
                onClick={() => onOpenDetail({ type: 'album', name: alb.name })}
                className="text-left space-y-1.5 group"
              >
                <div className="aspect-square rounded-2xl overflow-hidden border border-white/20">
                  <img
                    src={alb.artwork || DEFAULT_COVER_ART}
                    alt={alb.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <p className="text-xs font-semibold text-white truncate">{alb.name}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Track Listing */}
      <section className="space-y-2.5">
        <h3 className="text-base font-bold text-white">
          {detail.type === 'artist' ? 'Top Tracks' : 'Tracks'}
        </h3>

        {resolved.tracks.length === 0 ? (
          <div className="rounded-2xl glass-surface p-6 text-center space-y-2">
            <Disc3 className="w-6 h-6 text-[#C4B5FD] mx-auto" />
            <p className="text-xs text-[#C4B5FD]">No tracks available in this collection.</p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {resolved.tracks.map((track, idx) => {
              const active = currentTrack?.id === track.id;
              return (
                <div
                  key={`${track.id}-${idx}`}
                  className={`flex items-center gap-3 px-3 py-2 rounded-2xl transition-colors ${
                    active ? 'glass-surface' : 'hover:bg-white/[0.06]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      active ? togglePlayPause() : void playTrack(track.id, queueIds)
                    }
                    className="flex flex-1 min-w-0 items-center gap-3 text-left min-h-[44px]"
                  >
                    <ArtworkTile
                      src={track.artworkDataUrl}
                      alt={track.title}
                      sizeClass="w-11 h-11"
                      radiusClass="rounded-xl"
                      isPlaying={active && isPlaying}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white truncate">{track.title}</p>
                      <p className="text-xs text-[#C4B5FD] truncate">
                        {track.artist} · {track.album}
                      </p>
                    </div>
                  </button>

                  <span className="text-xs font-mono-tabular text-[#C4B5FD] shrink-0">
                    {formatDuration(track.duration)}
                  </span>

                  <button
                    type="button"
                    aria-label={track.isFavorite ? 'Remove favorite' : 'Favorite'}
                    onClick={() => void toggleFavorite(track.id)}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#C4B5FD] hover:text-white"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        track.isFavorite ? 'fill-[#EC4899] text-[#EC4899]' : ''
                      }`}
                    />
                  </button>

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
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
