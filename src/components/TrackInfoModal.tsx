import React from 'react';
import { X } from 'lucide-react';
import type { Track } from '../types/music';
import { formatDuration, formatFileSize } from '../utils/formatters';

interface TrackInfoModalProps {
  track: Track | null;
  onClose: () => void;
}

export const TrackInfoModal: React.FC<TrackInfoModalProps> = ({ track, onClose }) => {
  if (!track) return null;

  const rows: { label: string; value: string }[] = [
    { label: 'Title', value: track.title },
    { label: 'Artist', value: track.artist },
    { label: 'Album', value: track.album },
    { label: 'Genre', value: track.genre },
    { label: 'Track #', value: track.trackNumber > 0 ? String(track.trackNumber) : '—' },
    { label: 'Duration', value: formatDuration(track.duration) },
    { label: 'Format', value: `${track.extension} (${track.mimeType})` },
    { label: 'File Size', value: formatFileSize(track.fileSize) },
    { label: 'Folder', value: track.folderPath },
    { label: 'File Name', value: track.fileName },
    { label: 'Play Count', value: String(track.playCount) },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl glass-surface-elevated p-6 space-y-5 max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Track Information</h3>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-full glass-circle-btn text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <dl className="divide-y divide-white/10 text-xs sm:text-sm">
          {rows.map((row) => (
            <div key={row.label} className="py-2.5 flex items-start justify-between gap-4">
              <dt className="text-[#C4B5FD] shrink-0">{row.label}</dt>
              <dd className="text-white text-right break-all font-mono-tabular">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
};
