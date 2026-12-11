import React from 'react';
import { ChevronLeft, Heart, MoreHorizontal, Pause, Play } from 'lucide-react';
import type { Track } from '../../types/music';
import { formatDuration } from '../../utils/formatters';
import { ArtworkTile } from '../ArtworkTile';

interface PageHeaderProps {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  onBack,
  backLabel = 'Back',
  rightSlot,
}) => (
  <header className="flex items-center justify-between gap-4 pt-1">
    {onBack ? (
      <button
        type="button"
        aria-label={backLabel}
        onClick={onBack}
        className="w-11 h-11 rounded-full glass-circle-btn flex items-center justify-center text-white shrink-0"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
    ) : (
      <div className="w-11 shrink-0" />
    )}

    <h1 className="text-lg sm:text-xl font-semibold text-white truncate">{title}</h1>

    <div className="shrink-0 flex items-center justify-end min-w-[44px]">
      {rightSlot ?? <div className="w-11" />}
    </div>
  </header>
);

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  metaText?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  actionLabel,
  onAction,
  metaText,
}) => (
  <div className="flex items-center justify-between gap-3">
    <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">{title}</h2>
    {onAction && actionLabel ? (
      <button
        type="button"
        onClick={onAction}
        className="text-xs font-medium text-[#C4B5FD] hover:text-white transition-colors min-h-[36px] px-2 rounded-full hover:bg-white/[0.06] whitespace-nowrap shrink-0"
      >
        {actionLabel}
      </button>
    ) : metaText ? (
      <span className="text-xs text-[#C4B5FD] font-mono-tabular whitespace-nowrap shrink-0">
        {metaText}
      </span>
    ) : null}
  </div>
);

interface GlassSwitchProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel: string;
}

export const GlassSwitch: React.FC<GlassSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={onChange}
    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 ${
      checked
        ? 'border-white/30 faliz-glow-btn'
        : 'border-white/20 bg-white/10 hover:bg-white/15'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`}
    />
  </button>
);

export const PlayingEqualizerBars: React.FC = () => (
  <span className="inline-flex items-end gap-[2px] h-3.5" aria-hidden="true">
    <span className="w-[2.5px] h-full rounded-full bg-white origin-bottom animate-eq-bar-1" />
    <span className="w-[2.5px] h-full rounded-full bg-white origin-bottom animate-eq-bar-2" />
    <span className="w-[2.5px] h-full rounded-full bg-white origin-bottom animate-eq-bar-3" />
  </span>
);

interface SongRowProps {
  track: Track;
  index?: number;
  showTrackNumber?: boolean;
  isActive: boolean;
  isPlaying: boolean;
  subtitle?: string;
  onPlay: () => void;
  onToggleFavorite?: () => void;
  onOpenMenu?: (anchorEl: HTMLElement) => void;
}

export const SongRow: React.FC<SongRowProps> = ({
  track,
  index,
  showTrackNumber = false,
  isActive,
  isPlaying,
  subtitle,
  onPlay,
  onToggleFavorite,
  onOpenMenu,
}) => (
  <div
    className={`group relative flex items-center gap-3 px-3 py-2 rounded-[18px] transition-colors duration-150 ${
      isActive
        ? 'glass-surface border-[#C084FC]/40'
        : 'border border-transparent hover:bg-white/[0.065]'
    }`}
  >
    {showTrackNumber && typeof index === 'number' && (
      <span className="w-6 text-center text-xs font-mono-tabular text-[#C4B5FD]/80 shrink-0">
        {isActive && isPlaying ? <PlayingEqualizerBars /> : index + 1}
      </span>
    )}

    <button
      type="button"
      onClick={onPlay}
      className="flex flex-1 min-w-0 items-center gap-3 text-left min-h-[46px]"
    >
      <div className="relative shrink-0">
        <ArtworkTile
          src={track.artworkDataUrl}
          alt={track.title}
          sizeClass="w-12 h-12"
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
        <p className="text-xs text-[#C4B5FD] truncate mt-0.5">
          {subtitle ?? track.artist}
        </p>
      </div>
    </button>

    <span className="text-xs font-mono-tabular text-[#C4B5FD]/90 shrink-0 hidden xs:inline sm:inline">
      {formatDuration(track.duration)}
    </span>

    {onToggleFavorite && (
      <button
        type="button"
        aria-label={track.isFavorite ? 'Remove favorite' : 'Favorite'}
        onClick={onToggleFavorite}
        className="w-10 h-10 rounded-full flex items-center justify-center text-[#C4B5FD] hover:text-white transition-colors shrink-0"
      >
        <Heart
          className={`w-4 h-4 ${
            track.isFavorite ? 'fill-[#EC4899] text-[#EC4899]' : ''
          }`}
        />
      </button>
    )}

    <button
      type="button"
      aria-label={isActive && isPlaying ? 'Pause' : 'Play'}
      onClick={onPlay}
      className={`w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0 transition-transform active:scale-95 ${
        isActive ? 'faliz-glow-btn' : 'glass-circle-btn'
      }`}
    >
      {isActive && isPlaying ? (
        <Pause className="w-4 h-4 fill-white" />
      ) : (
        <Play className="w-4 h-4 fill-white ml-0.5" />
      )}
    </button>

    {onOpenMenu && (
      <button
        type="button"
        aria-label={`More options for ${track.title}`}
        onClick={(e) => onOpenMenu(e.currentTarget)}
        className="w-10 h-10 rounded-full flex items-center justify-center text-[#C4B5FD] hover:text-white hover:bg-white/10 transition-colors shrink-0"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
    )}
  </div>
);
