import React, { useEffect, useMemo, useState } from 'react';
import { Disc3, Play, Shuffle, X } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import type { DetailViewState, Track } from '../types/music';
import { extractArtworkPalette } from '../utils/colorExtractor';
import { DEFAULT_COVER_ART, formatDuration } from '../utils/formatters';
import { ArtworkTile } from './ArtworkTile';
import { PageHeader, SectionHeader, SongRow } from './ui/GlassPrimitives';

interface CollectionDetailViewProps {
  detail: Exclude<DetailViewState, null>;
  onBack: () => void;
  onOpenDetail: (next: DetailViewState) => void;
  onOpenPlaylistModal?: (track: Track) => void;
  onInspectTrack?: (track: Track) => void;
}

export const CollectionDetailView: React.FC<CollectionDetailViewProps> = ({
  detail,
  onBack,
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
    toggleFavorite,
    enqueueNext,
  } = useMusic();

  const [actionTrack, setActionTrack] = useState<Track | null>(null);
  const [palette, setPalette] = useState({
    primary: 'rgba(168, 85, 247, 0.4)',
    secondary: 'rgba(59, 130, 246, 0.35)',
  });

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
        subtitle: `${list.length} ${list.length === 1 ? 'Track' : 'Tracks'} · ${albums.length} ${albums.length === 1 ? 'Album' : 'Albums'}`,
        artwork: list.find((t) => t.artworkDataUrl)?.artworkDataUrl ?? null,
        circularArtwork: true,
        tracks: list,
        topTracks: topTracks.slice(0, 5),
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
        subtitle: `${list.length} ${list.length === 1 ? 'Track' : 'Tracks'} · ${formatDuration(totalDuration)}${formats ? ` · ${formats}` : ''}`,
        artwork: list.find((t) => t.artworkDataUrl)?.artworkDataUrl ?? null,
        circularArtwork: false,
        tracks: list,
        topTracks: [] as Track[],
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
        subtitle: `${list.length} ${list.length === 1 ? 'Track' : 'Tracks'} · ${formatDuration(totalDuration)}`,
        artwork: list.find((t) => t.artworkDataUrl)?.artworkDataUrl ?? null,
        circularArtwork: false,
        tracks: list,
        topTracks: [] as Track[],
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
        subtitle: `${list.length} ${list.length === 1 ? 'Track' : 'Tracks'} · ${formatDuration(totalDuration)}`,
        artwork: list.find((t) => t.artworkDataUrl)?.artworkDataUrl ?? null,
        circularArtwork: false,
        tracks: list,
        topTracks: [] as Track[],
        albums: [] as { name: string; artwork: string | null; tracks: Track[] }[],
        artistName: null as string | null,
      };
    }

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
      subtitle: `${list.length} ${list.length === 1 ? 'Track' : 'Tracks'} · ${formatDuration(totalDuration)}`,
      artwork: pl?.coverImageDataUrl || list.find((t) => t.artworkDataUrl)?.artworkDataUrl || null,
      circularArtwork: false,
      tracks: list,
      topTracks: [] as Track[],
      albums: [] as { name: string; artwork: string | null; tracks: Track[] }[],
      artistName: null as string | null,
    };
  }, [detail, tracks, playlists]);

  useEffect(() => {
    void extractArtworkPalette(resolved.artwork).then(setPalette);
  }, [resolved.artwork]);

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
    <div className="space-y-7 pb-8">
      <PageHeader
        title={resolved.headerLabel}
        onBack={onBack}
        rightSlot={
          <button
            type="button"
            aria-label="Shuffle collection"
            onClick={handleShuffle}
            className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white"
          >
            <Shuffle className="w-4 h-4" />
          </button>
        }
      />

      {/* Artwork-Led Hero */}
      <section className="relative overflow-hidden rounded-3xl glass-surface-elevated p-6 sm:p-8 flex flex-col items-center text-center space-y-4">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-45 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 20%, ${palette.primary}, transparent 65%), radial-gradient(circle at 80% 90%, ${palette.secondary}, transparent 60%)`,
          }}
        />

        <div className="relative z-10 flex flex-col items-center space-y-4 w-full">
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-3 rounded-full blur-2xl pointer-events-none"
              style={{
                background: `linear-gradient(135deg, ${palette.primary}, ${palette.secondary})`,
              }}
            />
            <div
              className={`relative w-44 h-44 sm:w-52 sm:h-52 overflow-hidden border-2 border-white/25 shadow-2xl ${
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

          <div className="space-y-1 max-w-lg">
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

          <div className="flex items-center justify-center gap-3 w-full max-w-sm pt-1">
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
        </div>
      </section>

      {/* Artist Albums */}
      {resolved.albums.length > 0 && (
        <section className="space-y-3">
          <SectionHeader
            title="Albums"
            metaText={`${resolved.albums.length} ${resolved.albums.length === 1 ? 'Album' : 'Albums'}`}
          />
          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3.5">
            {resolved.albums.map((alb) => (
              <button
                key={alb.name}
                type="button"
                onClick={() => onOpenDetail({ type: 'album', name: alb.name })}
                className="text-left space-y-2 group rounded-2xl glass-surface p-2.5 hover:bg-white/[0.12] transition-colors"
              >
                <div className="aspect-square rounded-xl overflow-hidden border border-white/15">
                  <img
                    src={alb.artwork || DEFAULT_COVER_ART}
                    alt={alb.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{alb.name}</p>
                  <p className="text-[11px] text-[#C4B5FD] font-mono-tabular">
                    {alb.tracks.length} {alb.tracks.length === 1 ? 'track' : 'tracks'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Artist Top Tracks */}
      {detail.type === 'artist' && resolved.topTracks.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title="Top Tracks" />
          <div className="space-y-1">
            {resolved.topTracks.map((track, idx) => {
              const active = currentTrack?.id === track.id;
              const topQueueIds = resolved.topTracks.map((t) => t.id);
              return (
                <SongRow
                  key={`top-${track.id}-${idx}`}
                  track={track}
                  index={idx}
                  showTrackNumber
                  isActive={active}
                  isPlaying={isPlaying}
                  subtitle={`${track.album} · ${track.playCount} plays`}
                  onPlay={() =>
                    active ? togglePlayPause() : void playTrack(track.id, topQueueIds)
                  }
                  onToggleFavorite={() => void toggleFavorite(track.id)}
                  onOpenMenu={() => setActionTrack(track)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Complete Collection / Album Tracks */}
      <section className="space-y-3">
        <SectionHeader
          title={detail.type === 'artist' ? 'Complete Collection' : 'Tracks'}
          metaText={`${resolved.tracks.length} songs`}
        />

        {resolved.tracks.length === 0 ? (
          <div className="rounded-2xl glass-surface p-6 text-center space-y-2">
            <Disc3 className="w-6 h-6 text-[#C4B5FD] mx-auto" />
            <p className="text-xs text-[#C4B5FD]">No tracks available in this collection.</p>
          </div>
        ) : (
          <div className="space-y-1">
            {resolved.tracks.map((track, idx) => {
              const active = currentTrack?.id === track.id;
              return (
                <SongRow
                  key={`${track.id}-${idx}`}
                  track={track}
                  index={detail.type === 'album' && track.trackNumber > 0 ? track.trackNumber - 1 : idx}
                  showTrackNumber={detail.type === 'album'}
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
            })}
          </div>
        )}
      </section>

      {/* Action Sheet for Detail Rows */}
      {actionTrack && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActionTrack(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl glass-surface-elevated p-5 space-y-4"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-white/10">
              <ArtworkTile
                src={actionTrack.artworkDataUrl}
                alt={actionTrack.title}
                sizeClass="w-11 h-11"
                radiusClass="rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white truncate">{actionTrack.title}</p>
                <p className="text-xs text-[#C4B5FD] truncate">{actionTrack.artist}</p>
              </div>
              <button
                type="button"
                aria-label="Close"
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
                  enqueueNext(id);
                }}
                className="w-full px-4 py-3 rounded-xl text-left text-white hover:bg-white/10"
              >
                Play Next
              </button>
              {onOpenPlaylistModal && (
                <button
                  type="button"
                  onClick={() => {
                    const t = actionTrack;
                    setActionTrack(null);
                    onOpenPlaylistModal(t);
                  }}
                  className="w-full px-4 py-3 rounded-xl text-left text-white hover:bg-white/10"
                >
                  Add to Playlist
                </button>
              )}
              {onInspectTrack && (
                <button
                  type="button"
                  onClick={() => {
                    const t = actionTrack;
                    setActionTrack(null);
                    onInspectTrack(t);
                  }}
                  className="w-full px-4 py-3 rounded-xl text-left text-white hover:bg-white/10"
                >
                  Track Info
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
