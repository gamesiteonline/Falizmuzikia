import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';
import { DEFAULT_COVER_ART } from '../utils/formatters';

interface ArtworkTileProps {
  src?: string | null;
  alt: string;
  sizeClass?: string;
  radiusClass?: string;
  isPlaying?: boolean;
}

export const ArtworkTile: React.FC<ArtworkTileProps> = ({
  src,
  alt,
  sizeClass = 'w-12 h-12',
  radiusClass = 'rounded-xl',
  isPlaying = false,
}) => {
  const [failed, setFailed] = useState(false);
  const effectiveSrc = !failed && src ? src : DEFAULT_COVER_ART;

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#1D1142] border border-[#D8B4FE]/20 ${sizeClass} ${radiusClass}`}
    >
      {!failed ? (
        <img
          src={effectiveSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-500 ${
            isPlaying ? 'scale-[1.03]' : 'scale-100'
          }`}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#35166E] to-[#120A33] text-[#C4B5FD]">
          <Disc3 className="w-1/2 h-1/2 opacity-80" />
        </div>
      )}
    </div>
  );
};
